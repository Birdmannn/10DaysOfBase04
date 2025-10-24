# Fund Manager Frontend - Contract Interface

A modern, stylish web frontend for interacting with the smart contract at `0x2D67c47529c39ECBc9D7e5C4991D96Fd29C810ED` on Base Sepolia testnet.

## 🎨 Design Features

### Modern UI/UX
- **Gradient Backgrounds**: Beautiful blue-to-purple gradient theme
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile
- **Dark Mode Support**: Automatic dark mode detection with Tailwind CSS
- **Smooth Animations**: Fade-in effects, hover states, and loading animations
- **Accessibility**: WCAG compliant with reduced motion support

### Visual Components
- **Sticky Header**: Navigation bar with wallet connection status
- **Stats Cards**: Display contract balance, user balance, and contract address
- **Alert System**: Error and success notifications with transaction links
- **Input Controls**: Styled number input with ETH denomination
- **Action Buttons**: Gradient buttons with ripple effects on click

## 🚀 Features

### Wallet Integration
- Connect wallet using Base Account SDK
- Display connected address in header
- Automatic balance fetching on connection

### Contract Interactions
- **View Contract Balance**: Real-time ETH balance of the contract
- **View User Balance**: Your wallet's ETH balance
- **Fund Contract**: Send ETH to the contract with custom amounts
- **Transaction Tracking**: View transaction hash and link to BaseScan

### User Experience
- Loading states during transactions
- Error handling with clear messages
- Success notifications with BaseScan links
- Responsive form validation
- Disabled states for invalid inputs

## 🛠️ Technology Stack

- **React 19**: Modern UI framework with hooks
- **TypeScript**: Type-safe development
- **Tailwind CSS 4**: Utility-first CSS framework
- **Vite**: Lightning-fast build tool
- **Viem**: Ethereum utilities
- **Base Account SDK**: Smart contract interaction

## 📦 Project Structure

```
src/
├── App.tsx          # Main component with all logic
├── App.css          # Custom animations and styles
├── index.css        # Tailwind imports
└── main.tsx         # Entry point
```

## 🎯 Component Architecture

### App State
```typescript
interface AppState {
  isConnected: boolean;      // Wallet connection status
  address: string | null;    // Connected wallet address
  balance: string;           // Contract balance in ETH
  userBalance: string;       // User wallet balance in ETH
  fundAmount: string;        // Amount to send
  isLoading: boolean;        // Transaction loading state
  error: string | null;      // Error messages
  success: string | null;    // Success messages
  txHash: string | null;     // Transaction hash
}
```

### Key Functions
- `initializeSDK()`: Initialize Base Account SDK
- `connectWallet()`: Connect user's wallet
- `fetchBalances()`: Fetch contract and user balances
- `handleFund()`: Send ETH to contract

## 🎨 CSS Styling

### Custom Animations
- **fadeIn**: Smooth entrance animation for alerts
- **spin**: Loading spinner animation
- **pulse**: Pulsing effect for active states
- **Button ripple**: Click effect on buttons

### Color Scheme
- **Primary**: Blue (#3b82f6) to Purple (#8b5cf6)
- **Success**: Green (#10b981)
- **Error**: Red (#ef4444)
- **Neutral**: Gray/Slate for backgrounds

### Responsive Breakpoints
- Mobile: < 640px
- Tablet: 640px - 1024px
- Desktop: > 1024px

## 🔧 Configuration

### Environment Variables
```env
VITE_CONTRACT_ADDRESS=0x2D67c47529c39ECBc9D7e5C4991D96Fd29C810ED
```

### Contract ABI
The contract supports:
- `balances(address)`: View user balance
- `fund()`: Payable function to fund contract
- `getBalance()`: View contract balance
- `receive()`: Accept ETH transfers

## 🚀 Getting Started

### Installation
```bash
npm install
```

### Development
```bash
npm run dev
```
Open http://localhost:5173 in your browser.

### Build
```bash
npm run build
```

### Preview
```bash
npm run preview
```

## 📱 Usage Guide

1. **Connect Wallet**: Click "Connect Wallet" button in header
2. **View Balances**: Check contract and user balances in stats cards
3. **Enter Amount**: Input ETH amount to send (e.g., 0.1)
4. **Send Funds**: Click "Send Funds" button
5. **Confirm**: Approve transaction in your wallet
6. **Track**: View transaction on BaseScan via success notification

## 🌐 Network

- **Chain**: Base Sepolia Testnet
- **Explorer**: https://sepolia.basescan.org
- **Contract**: 0x2D67c47529c39ECBc9D7e5C4991D96Fd29C810ED

## 🎓 Learning Resources

- [Base Documentation](https://docs.base.org)
- [Tailwind CSS](https://tailwindcss.com)
- [React Documentation](https://react.dev)
- [Viem Documentation](https://viem.sh)

## 📝 Notes

- All transactions are on Base Sepolia testnet
- Requires testnet ETH for transactions
- Wallet connection is optional for viewing balances
- Transaction confirmation required in wallet

## 🤝 Support

For issues or questions, check:
- BaseScan for transaction details
- Browser console for error logs
- Contract address on BaseScan for contract info

