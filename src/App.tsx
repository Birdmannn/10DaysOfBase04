import { useState, useEffect } from "react";
import {
  createBaseAccountSDK,
  type ProviderInterface,
} from "@base-org/account";
import { parseEther, formatEther, encodeFunctionData, getAddress } from "viem";
import "./App.css";
import { baseSepolia } from "viem/chains";

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS;
const PAYMASTER = import.meta.env.VITE_PAYMASTER_SERVICE_URL;

interface WalletState {
  isConnected: boolean;
  userAddress: string | null;
  subAccountAddress: string | null;
  userBalance: string;
  subAccountBalance: string;
  contractBalance: string;
  isLoading: boolean;
  error: string | null;
  txHash: string | null;
  fundAmount: string;
}

const ABI = [
  {
    inputs: [{ internalType: "address", name: "", type: "address" }],
    name: "balances",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "fund",
    outputs: [{ internalType: "bool", name: "", type: "bool" }],
    stateMutability: "payable",
    type: "function",
  },
  {
    inputs: [],
    name: "getBalance",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  { stateMutability: "payable", type: "receive" },
];

export default function App() {
  const [walletState, setWalletState] = useState<WalletState>({
    isConnected: false,
    userAddress: null,
    subAccountAddress: null,
    userBalance: "0",
    subAccountBalance: "0",
    contractBalance: "0",
    isLoading: false,
    error: null,
    txHash: null,
    fundAmount: "0.01",
  });

  const [provider, setProvider] = useState<ProviderInterface | null>(null);
  const [connected, setConnected] = useState(false); // Whether wallet is connected
  const [universalAccount, setUniversalAccount] = useState(""); // Main wallet address (EOA)
  const [subAccount, setSubAccount] = useState(null); // Subaccount (smart wallet) object
  const [status, setStatus] = useState(""); // Status message to display to user
  const [loading, setLoading] = useState(false); // Loading state for async operations

  useEffect(() => {
    initializeSDK();
  }, []);

  const initializeSDK = async () => {
    try {
      const baseSDK = createBaseAccountSDK({
        appName: "Fund Manager",
        appLogoUrl: "https://basescan.org/images/logo-light.svg",
        appChainIds: [baseSepolia.id],
      });

      const providerInstance = baseSDK.getProvider();
      setProvider(providerInstance);
    } catch (err) {
      console.error("Failed to initialize SDK:", err);
      setWalletState((prev) => ({
        ...prev,
        error: "Failed to initialize SDK",
      }));
    }
  };

  const fetchBalances = async (
    userAddr: string,
    subAcctAddr: string | null
  ) => {
    if (!provider) return;

    try {
      const userBal = (await provider.request({
        method: "eth_getBalance",
        params: [userAddr, "latest"],
      })) as string;

      const contractBal = (await provider.request({
        method: "eth_getBalance",
        params: [CONTRACT_ADDRESS, "latest"],
      })) as string;

      setWalletState((prev) => ({
        ...prev,
        userBalance: formatEther(BigInt(userBal)),
        contractBalance: formatEther(BigInt(contractBal)),
      }));

      if (subAcctAddr) {
        const subAcctBal = (await provider.request({
          method: "eth_getBalance",
          params: [subAcctAddr, "latest"],
        })) as string;

        setWalletState((prev) => ({
          ...prev,
          subAccountBalance: formatEther(BigInt(subAcctBal)),
        }));
      }
    } catch (err) {
      console.error("Failed to fetch balances:", err);
    }
  };

  const handleConnect = async () => {
    if (!provider) {
      setWalletState((prev) => ({
        ...prev,
        error: "Provider not initialized",
      }));
      return;
    }

    setWalletState((prev) => ({
      ...prev,
      isLoading: true,
    }));
    setStatus("Connecting to Base Account...");

    try {
      // Request account access using EIP-1102
      const accounts = (await provider.request({
        method: "eth_requestAccounts",
        params: [],
      })) as string[];

      const universalAddr = accounts[0];
      setUniversalAccount(universalAddr);

      // Check for existing subaccount for this domain
      setStatus("Checking for existing Sub Account...");
      const response = (await provider.request({
        method: "wallet_getSubAccounts",
        params: [
          {
            account: universalAddr,
            domain: window.location.origin,
          },
        ],
      })) as { subAccounts: any[] };

      //   const existingSubAccount = response.subAccounts[0];
      const sub = response.subAccounts;
      const existingSubAccount =
        sub && sub.length > 0 ? sub[0] : console.log("None found... 450");

      if (existingSubAccount) {
        // Use existing subaccount
        setSubAccount(existingSubAccount);
        setWalletState((prev) => ({
          ...prev,
          isConnected: true,
          userAddress: universalAddr,
          subAccountAddress: existingSubAccount.address,
          isLoading: false,
        }));
        setStatus("✅ Connected! Sub Account ready");
      } else {
        // Create a new subaccount (smart wallet)
        setStatus("Creating Sub Account...");
        const newSubAccount = (await provider.request({
          method: "wallet_addSubAccount",
          params: [
            {
              account: {
                type: "create",
              },
            },
          ],
        })) as any;

        setWalletState((prev) => ({
          ...prev,
          isConnected: true,
          userAddress: universalAddr,
          subAccountAddress: newSubAccount.address,
          isLoading: false,
        }));
        setSubAccount(newSubAccount);
        setStatus("✅ Connected! Sub Account created and ready");
      }

      setConnected(true);
    } catch (error) {
      console.error("Connection error:", error);
      setStatus(`Error: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  const connectWallet = async () => {
    if (!provider) {
      setWalletState((prev) => ({
        ...prev,
        error: "Provider not initialized",
      }));
      return;
    }

    try {
      setWalletState((prev) => ({ ...prev, isLoading: true, error: null }));

      const accounts = (await provider.request({
        method: "eth_requestAccounts",
        params: [],
      })) as string[];

      const userAddr = accounts[0];

      let existingSubAccount = null;

      try {
        const res = (await provider.request({
          method: "wallet_getSubAccounts",
          params: [
            {
              account: userAddr,
              domain: window.location.origin,
            },
          ],
        })) as { subAccounts: any[] };

        if (res.subAccounts && res.subAccounts.length > 0) {
          existingSubAccount = res.subAccounts[0];
          console.log("subaccount ready 750");
        }
      } catch (err) {
        console.log("No existing subaccounts found, will create new one");
      }

      let finalSubAccount = existingSubAccount;

      if (!existingSubAccount) {
        try {
          const newSubAccount = (await provider.request({
            method: "wallet_addSubAccount",
            params: [
              {
                account: {
                  type: "smart",
                },
              },
            ],
          })) as any;

          finalSubAccount = newSubAccount;
        } catch (err) {
          console.error("Failed to create subaccount:", err);
          // Fallback to standard create if smart type fails
          try {
            const fallbackSubAccount = (await provider.request({
              method: "wallet_addSubAccount",
              params: [
                {
                  account: {
                    type: "create",
                  },
                },
              ],
            })) as any;

            finalSubAccount = fallbackSubAccount;
          } catch (fallbackErr) {
            console.error(
              "Failed to create subaccount with fallback:",
              fallbackErr
            );
          }
        }
      }

      const subAccountAddr =
        finalSubAccount?.address ||
        (typeof finalSubAccount === "string" ? finalSubAccount : null);

      setWalletState((prev) => ({
        ...prev,
        isConnected: true,
        userAddress: userAddr,
        subAccountAddress: subAccountAddr,
        isLoading: false,
      }));

      await fetchBalances(userAddr, subAccountAddr);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Connection failed";
      setWalletState((prev) => ({
        ...prev,
        error: errorMsg,
        isLoading: false,
      }));
    }
  };

  const sendFunds = async () => {
    if (!provider || !walletState.userAddress) {
      setWalletState((prev) => ({
        ...prev,
        error: "Wallet not connected",
      }));
      return;
    }

    if (!walletState.subAccountAddress) {
      setWalletState((prev) => ({
        ...prev,
        error: "Subaccount not initialized",
      }));
      return;
    }

    try {
      setWalletState((prev) => ({
        ...prev,
        isLoading: true,
        error: null,
        txHash: null,
      }));

      const amount = parseEther(walletState.fundAmount);

      // Step 1: Fund the subaccount from user's wallet
      setWalletState((prev) => ({
        ...prev,
        error: null,
      }));

      await provider.request({
        method: "eth_sendTransaction",
        params: [
          {
            from: walletState.userAddress,
            to: walletState.subAccountAddress,
            value: "0x" + amount.toString(16),
            data: "0x",
          },
        ],
      });

      // Wait for subaccount to be funded
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Step 2: Fund the contract from subaccount
      const fundContractTx = await provider.request({
        method: "eth_sendTransaction",
        params: [
          {
            from: walletState.subAccountAddress,
            to: CONTRACT_ADDRESS,
            value: "0x" + amount.toString(16),
            data: "0x",
          },
        ],
      });

      setWalletState((prev) => ({
        ...prev,
        txHash: fundContractTx as string,
        isLoading: false,
      }));

      // Wait for transactions to be mined
      setTimeout(() => {
        fetchBalances(walletState.userAddress!, walletState.subAccountAddress!);
      }, 3000);
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : "Transaction failed";
      setWalletState((prev) => ({
        ...prev,
        error: errorMsg,
        isLoading: false,
      }));
    }
  };

  const handleFunding = async () => {
    console.log("Got here 1.");
    // setLoading(true);
    setWalletState((prev) => ({
      ...prev,
      error: null,
      isLoading: true,
    }));

    try {
      if (!provider || !walletState.subAccountAddress) {
        throw new Error("Wallet or Sub Account not ready");
      }
      console.log("Got here");
      //   console.log(await provider.request({ method: "wallet_getCapabilities" }));
      const caps = await provider.request({
        method: "wallet_getCapabilities",
        params: [walletState.subAccountAddress],
      });
      console.log(caps);
      const amount = walletState.fundAmount;

      setStatus("Encoding contract call...");

      // Encode the fundMe function call using the contract ABI
      const data = encodeFunctionData({
        abi: ABI,
        functionName: "fund",
        args: [],
      });

      // Convert ETH amount to wei and then to hexadecimal
      // Example: 0.0009 ETH = 900000000000000 wei
      const valueInWei = parseEther(amount.toString());
      const valueHex = `0x${valueInWei.toString(16)}`;

      console.log("Transaction details:", {
        fundAmount: amount,
        valueInWei: valueInWei.toString(),
        valueHex: valueHex,
        expectedWei: "90000", // 0.0009 ETH in wei
        match: true,
        data: data,
      });

      setStatus("Sending transaction from Sub Account...");

      // Send transaction using wallet_sendCalls (EIP-5792)
      // This allows batch transactions and is supported by Base Account SDK
      const callsId = await provider.request({
        method: "wallet_sendCalls",
        params: [
          {
            version: "2.0",
            atomicRequired: true,
            from: getAddress(walletState.subAccountAddress), // Transaction sent from subaccount with checksummed address
            chainId: `0x${baseSepolia.id.toString(16)}`, // Base Sepolia chain ID as number
            gasLimit: "0x100000", // 1,000,000 gas limit as string
            capabilities: {
              paymasterUrl: PAYMASTER,
            },
            calls: [
              {
                to: getAddress(CONTRACT_ADDRESS), // FundMe contract address (checksummed)
                value: valueHex, // Amount of ETH to send as string
                data: data, // Encoded function call
              },
            ],
          },
        ],
      });

      setWalletState((prev) => ({
        ...prev,
        txHash: callsId as string,
        isLoading: false,
      }));

      setStatus(
        `✅ Funded ${amount} ETH from Sub Account!\n📋 Batch Call ID: ${
          (callsId as { id: string }).id || callsId
        }`
      );

      console.log("Transaction details:", {
        from: walletState.subAccountAddress,
        to: CONTRACT_ADDRESS,
        value: valueHex,
        data: data,
        callsId: callsId,
      });
    } catch (error) {
      console.log("Got here 250");
      console.error("Funding error:", error);
      setStatus(`Error: ${(error as Error).message || "Transaction failed"}`);
    } finally {
      console.log("Got here 500");
      setLoading(false);
      setWalletState((prev) => ({
        ...prev,
        isLoading: false,
      }));
      setTimeout(() => {
        fetchBalances(walletState.userAddress!, walletState.subAccountAddress!);
      }, 3000);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Fund Manager
          </h1>
          <button
            onClick={connectWallet}
            disabled={walletState.isLoading}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {walletState.isLoading
              ? "Connecting..."
              : walletState.isConnected
              ? `${walletState.userAddress?.slice(
                  0,
                  6
                )}...${walletState.userAddress?.slice(-4)}`
              : "Connect Wallet"}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Error Alert */}
        {walletState.error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg">
            <h3 className="font-semibold text-red-900 dark:text-red-200">
              Error
            </h3>
            <p className="text-red-800 dark:text-red-300 text-sm mt-1">
              {walletState.error}
            </p>
          </div>
        )}

        {/* Success Alert */}
        {walletState.txHash && (
          <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 rounded-lg">
            <h3 className="font-semibold text-emerald-900 dark:text-emerald-200">
              Transaction Sent
            </h3>
            <p className="text-emerald-800 dark:text-emerald-300 text-sm mt-1">
              Your transaction has been submitted.
            </p>
            <a
              href={`https://sepolia.basescan.org/tx/${walletState.txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-600 dark:text-emerald-400 hover:underline text-sm font-medium mt-2 inline-block"
            >
              View on BaseScan →
            </a>
          </div>
        )}

        {/* Balances Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {/* User Address Card */}
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-lg p-6">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide mb-3">
              Your Address
            </h3>
            {walletState.userAddress ? (
              <div>
                <p className="text-xs font-mono bg-gray-50 dark:bg-slate-800 p-3 rounded text-gray-600 dark:text-gray-400 break-all mb-3">
                  {walletState.userAddress}
                </p>
                <a
                  href={`https://sepolia.basescan.org/address/${walletState.userAddress}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 dark:text-blue-400 hover:underline text-xs font-medium"
                >
                  View on BaseScan
                </a>
              </div>
            ) : (
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                Not connected
              </p>
            )}
          </div>

          {/* User Balance Card */}
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-lg p-6">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide mb-3">
              Your Balance
            </h3>
            <p className="text-3xl font-semibold text-gray-900 dark:text-white">
              {parseFloat(walletState.userBalance).toFixed(4)}
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">ETH</p>
          </div>

          {/* Sub Account Card */}
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-lg p-6">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide mb-3">
              Sub Account
            </h3>
            {walletState.subAccountAddress ? (
              <div>
                <p className="text-xs font-mono bg-gray-50 dark:bg-slate-800 p-3 rounded text-gray-600 dark:text-gray-400 break-all mb-3">
                  {walletState.subAccountAddress}
                </p>
                <a
                  href={`https://sepolia.basescan.org/address/${walletState.subAccountAddress}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 dark:text-blue-400 hover:underline text-xs font-medium"
                >
                  View on BaseScan
                </a>
              </div>
            ) : (
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                Not created
              </p>
            )}
          </div>

          {/* Sub Account Balance Card */}
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-lg p-6">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide mb-3">
              Sub Account Balance
            </h3>
            <p className="text-3xl font-semibold text-gray-900 dark:text-white">
              {parseFloat(walletState.subAccountBalance).toFixed(4)}
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">ETH</p>
          </div>
        </div>

        {/* Contract Balance & Fund Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Contract Balance */}
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-lg p-6">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide mb-3">
              Contract Balance
            </h3>
            <p className="text-4xl font-semibold text-gray-900 dark:text-white">
              {parseFloat(walletState.contractBalance).toFixed(4)}
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">ETH</p>
            <p className="text-xs text-gray-500 dark:text-gray-500 mt-4">
              Contract: {CONTRACT_ADDRESS?.slice(0, 6)}...
              {CONTRACT_ADDRESS?.slice(-4)}
            </p>
          </div>

          {/* Fund Section */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-lg p-6">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide mb-6">
              Send Funds to Contract
            </h3>

            {!walletState.isConnected ? (
              <div className="text-center py-8">
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Please connect your wallet to send funds
                </p>
                <button
                  onClick={connectWallet}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
                >
                  Connect Wallet
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Amount (ETH)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      value={walletState.fundAmount}
                      onChange={(e) =>
                        setWalletState((prev) => ({
                          ...prev,
                          fundAmount: e.target.value,
                        }))
                      }
                      placeholder="0.01"
                      step="0.001"
                      min="0"
                      className="w-full px-4 py-2.5 border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    />
                    <span className="absolute right-4 top-2.5 text-gray-500 dark:text-gray-400 text-sm font-medium">
                      ETH
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleFunding}
                  disabled={walletState.isLoading || !walletState.fundAmount}
                  className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {walletState.isLoading ? "Processing..." : "Send Funds"}
                </button>

                <p className="text-xs text-gray-600 dark:text-gray-400 mt-4">
                  This will: (1) Fund your subaccount from your wallet, then (2)
                  Fund the contract from your subaccount.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center text-sm text-gray-600 dark:text-gray-400">
          Fund Manager · Base Chain
        </div>
      </footer>
    </div>
  );
}
