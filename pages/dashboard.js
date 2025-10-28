import { useState, useEffect } from 'react';
import Head from 'next/head';
import { ethers } from 'ethers';

import { REGISTRY_CONTRACT_ADDRESS, REGISTRY_ABI } from '../constants';
import Notary from '../components/Notary';
import Credentials from '../components/Credentials';
import LegacyPact from '../components/LegacyPact';



export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('notary');

  // State for wallet connection
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [contract, setContract] = useState(null);

  // This is the upgraded connectWallet function
  const connectWallet = async () => {
    try {
      if (typeof window.ethereum === 'undefined') {
        alert("Please install MetaMask!");
        return;
      }

      // --- Network Switching Logic ---
      const sepoliaChainId = '0xaa36a7'; // 11155111 in hex

      try {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: sepoliaChainId }],
        });
      } catch (switchError) {
        if (switchError.code === 4902) {
          alert("Please add the Sepolia testnet to your MetaMask!");
        } else {
          console.error("User rejected network switch:", switchError);
          return; 
        }
      }
      // --- END: Network Switching Logic ---

      // Request account access (this will run *after* they switch)
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const userAccount = accounts[0];
      setAccount(userAccount);

      // === THE DEFINITIVE FIX IS HERE ===
      // 1. Initialize ethers provider
      const ethersProvider = new ethers.BrowserProvider(window.ethereum);
      setProvider(ethersProvider);

      // 2. Get the signer
      const signer = await ethersProvider.getSigner();

      // 3. Create the contract instance with the PROVIDER (for reads)
      const registryContract = new ethers.Contract(
        REGISTRY_CONTRACT_ADDRESS,
        REGISTRY_ABI,
        ethersProvider
      );

      // 4. Create a *new* instance of the contract connected to the SIGNER (for writes)
      const contractWithSigner = registryContract.connect(signer);

      // 5. Save the contract that can read AND write
      setContract(contractWithSigner); 
      // === END OF FIX ===

    } catch (error) {
      console.error("Error connecting wallet:", error);
    }
  };

  // Helper function to format the address
  const formatAddress = (addr) => {
    return `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <Head>
        <title>VeriTrust Dashboard</title>
      </Head>

      <header className="flex justify-between items-center mb-12">
        <h1 className="text-4xl font-bold text-blue-400">VeriTrust Dashboard</h1>

        <button
          onClick={account ? null : connectWallet} 
          className="px-6 py-2 bg-blue-600 rounded-lg font-semibold hover:bg-blue-700 transition"
          disabled={!!account} 
        >
          {account ? formatAddress(account) : "Connect Wallet"}
        </button>
      </header>

      {/* Tab Navigation Buttons */}
      <nav className="flex space-x-4 border-b border-gray-700 mb-8">
        <TabButton
          title="Public Notary (Project 1)"
          isActive={activeTab === 'notary'}
          onClick={() => setActiveTab('notary')}
        />
        <TabButton
          title="Academic Credentials (Project 2)"
          isActive={activeTab === 'credentials'}
          onClick={() => setActiveTab('credentials')}
        />
        <TabButton
          title="Legacy Pact (Project 3)"
          isActive={activeTab === 'pact'}
          onClick={() => setActiveTab('pact')}
        />
      </nav>

      {/* Tab Content Area */}
      <main>
        {activeTab === 'notary' && (
          // Pass the contract object to the Notary component
          <Notary contract={contract} provider={provider} />
        )}

        {activeTab === 'credentials' && (
   <Credentials contract={contract} provider={provider} account={account} />
 )}
        {activeTab === 'pact' && (
  <LegacyPact provider={provider} account={account} />
)}
      </main>
    </div>
  );
}

// A helper component to make the tab buttons look nice
function TabButton({ title, isActive, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`pb-4 px-1 text-lg font-medium border-b-4
        ${isActive
          ? 'border-blue-500 text-white'
          : 'border-transparent text-gray-400 hover:text-gray-200'
        }
      `}
    >
      {title}
    </button>
  );
}