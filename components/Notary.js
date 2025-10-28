import { useState } from 'react';
import { ethers } from 'ethers';
import CryptoJS from 'crypto-js';
import { REGISTRY_CONTRACT_ADDRESS, REGISTRY_ABI } from '../constants';

// Helper to create a contract instance (providerOrSigner can be a Provider or a Signer)
const getContract = (providerOrSigner) => {
  return new ethers.Contract(REGISTRY_CONTRACT_ADDRESS, REGISTRY_ABI, providerOrSigner);
};


// This is the UI for your Project 1
export default function Notary({ contract, provider }) {
  const [file, setFile] = useState(null);
  const [fileHash, setFileHash] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Verification state
  const [verifyFile, setVerifyFile] = useState(null);
  const [verifyFileHash, setVerifyFileHash] = useState(null);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState({ type: '', text: '' });
  const [verifyStatus, setVerifyStatus] = useState("");


  // --- Helper Function to Calculate Hash ---
  // --- Helper Function to Calculate Hash ---
const calculateHash = (fileToHash) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      // Add a try/catch here to find hidden errors
      try {
        const data = e.target.result;
        const hash = CryptoJS.SHA256(CryptoJS.lib.WordArray.create(data));
        const hashString = '0x' + hash.toString(CryptoJS.enc.Hex);
        resolve(hashString);
      } catch (err) {
        console.error("Error during hash calculation:", err);
        reject(err); // Reject the promise if hashing fails
      }
    };

    reader.onerror = (err) => {
      console.error("Error reading file:", err);
      reject(err); // Reject the promise if file reading fails
    };

    reader.readAsArrayBuffer(fileToHash);
  });
};
  // --- Handle File Uploads ---
  const handleFileChange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    setMessage({ type: '', text: '' });
    setLoading(true);
    try {
      const hash = await calculateHash(f);
      setFileHash(hash);
    } catch (err) {
      setMessage({ type: 'error', text: 'Error calculating hash.' });
    }
    setLoading(false);
  };

  const handleVerifyFileChange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setVerifyFile(f);
    setVerifyMessage({ type: '', text: '' });
    setVerifyLoading(true);
    try {
      const hash = await calculateHash(f);
      setVerifyFileHash(hash);
    } catch (err) {
      setVerifyMessage({ type: 'error', text: 'Error calculating hash.' });
    }
    setVerifyLoading(false);
  };

  // --- Smart Contract Functions ---

  // 1. Notarize (Write Transaction)
  // const handleNotarize = async () => {
  //   if (!contract || !fileHash) return;

  //   setLoading(true);
  //   setMessage({ type: '', text: 'Sending transaction to MetaMask...' });

  //   try {
  //     const tx = await contract.notarizePublic(fileHash);
  //     setMessage({ type: 'info', text: 'Waiting for transaction to be mined...' });

  //     await tx.wait(); // Wait for 1 block confirmation

  //     setMessage({ type: 'success', text: `Success! File notarized in transaction: ${tx.hash}` });
  //     setFile(null);
  //     setFileHash(null);
  //   } catch (error) {
  //     console.error(error);
  //     setMessage({ type: 'error', text: error.reason || 'Transaction failed.' });
  //   }
  //   setLoading(false);
  // };
  // 1. Notarize (Write Transaction)
const handleNotarize = async () => {
  // If no file selected
  if (!fileHash) {
    setMessage({ type: 'error', text: 'Please select a file first.' });
    return;
  }

  // If we don't have a signer available, try to build one from provider
  let writeContract = null;
  try {
    if (contract) {
      // parent passed a contract (already connected to signer)
      writeContract = contract;
    } else if (provider) {
      const signer = await provider.getSigner();
      writeContract = getContract(signer);
    } else {
      setMessage({ type: 'error', text: 'Please connect your wallet (Connect Wallet) first.' });
      return;
    }
  } catch (err) {
    console.error("Error preparing contract for write:", err);
    setMessage({ type: 'error', text: 'Wallet not available. Reconnect and try again.' });
    return;
  }

  setLoading(true);
  setMessage({ type: '', text: 'Sending transaction to MetaMask...' });

  try {
    const tx = await writeContract.notarizePublic(fileHash);
    setMessage({ type: 'info', text: 'Waiting for transaction to be mined...' });

    await tx.wait(); // Wait for 1 block confirmation

    setMessage({ type: 'success', text: `Success! File notarized in transaction: ${tx.hash}` });
    setFile(null);
    setFileHash(null);
  } catch (error) {
    console.error(error);
    setMessage({ type: 'error', text: error?.reason || error?.message || 'Transaction failed.' });
  }
  setLoading(false);
};


  // 2. Verify (Read-Only)
//   const handleVerify = async () => {
//   try {
//     setVerifyStatus("Verifying on blockchain...");
//     const fileBuffer = await verifyFile.arrayBuffer();
//     const hashBuffer = await crypto.subtle.digest("SHA-256", fileBuffer);
//     const hashArray = Array.from(new Uint8Array(hashBuffer));
//     const hashHex = hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
//     const verifyFileHash = "0x" + hashHex;

//     console.log("Verifying file hash:", verifyFileHash);

//     const record = await readOnlyContract.getRecord(verifyFileHash);
//     console.log("Record fetched:", record);

//     if (!record || !record.exists) {
//       setVerifyStatus("This file has NOT been notarized.");
//       return;
//     }

//     const issuer = record.issuer ? record.issuer.toString() : "Unknown";
//     const timestamp = record.timestamp ? record.timestamp.toString() : "0";
//     const recordType = record.rType !== undefined ? record.rType.toString() : "N/A";
//     const studentName = record.studentName || "N/A";

//     setVerifyStatus(
//       `✅ File is VERIFIED! \n
//       Issuer: ${issuer}\n
//       Timestamp: ${new Date(timestamp * 1000).toLocaleString()}\n
//       Record Type: ${recordType}\n
//       Student Name: ${studentName}`
//     );
//   } catch (error) {
//     console.error("Verification error:", error);
//     setVerifyStatus("Error fetching record.");
//   }
// };

// 2. Verify (Read-Only)
const handleVerify = async () => {
  try {
    setVerifyStatus("Verifying on blockchain...");

    // Ensure we have a file selected
    if (!verifyFile) {
      setVerifyStatus("Please choose a file to verify.");
      return;
    }

    // Create read-only contract from provider if possible, else from contract (which might be signer-connected)
    let readOnlyContract = null;
    if (provider) {
      readOnlyContract = getContract(provider);
    } else if (contract) {
      // If only write contract is available, use it for reading too
      readOnlyContract = contract;
    } else {
      setVerifyStatus("Please connect your wallet (Connect Wallet) to verify.");
      return;
    }

    // Calculate SHA-256 hash (same method you used for notarize)
    const fileBuffer = await verifyFile.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest("SHA-256", fileBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
    const verifyFileHash = "0x" + hashHex;

    console.log("Verifying file hash:", verifyFileHash);

    // Call the contract getter
    const record = await readOnlyContract.getRecord(verifyFileHash);
    console.log("Record fetched:", record);

    // Some ethers versions return arrays, some return objects. Normalize:
    // If it's array-like, destructure:
    let exists, issuer, timestamp, rType, studentName;
    if (Array.isArray(record)) {
      [exists, issuer, timestamp, rType, studentName] = record;
    } else {
      exists = record.exists;
      issuer = record.issuer;
      timestamp = record.timestamp;
      rType = record.rType;
      studentName = record.studentName;
    }

    // Convert BigNumber to string if necessary
    const tsNumber = timestamp && timestamp.toString ? timestamp.toString() : timestamp || "0";

    if (!exists) {
      setVerifyStatus("This file has NOT been notarized.");
      return;
    }

    const issuerStr = issuer ? issuer.toString() : "Unknown";
    const recordTypeStr = rType !== undefined ? rType.toString() : "N/A";
    const studentNameStr = studentName || "N/A";

    setVerifyStatus(
      `✅ File is VERIFIED!\nIssuer: ${issuerStr}\nTimestamp: ${new Date(Number(tsNumber) * 1000).toLocaleString()}\nRecord Type: ${recordTypeStr}\nStudent Name: ${studentNameStr}`
    );
  } catch (error) {
    console.error("Verification error:", error);
    setVerifyStatus("Error fetching record.");
  }
};



  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

      {/* --- NOTARIZE CARD --- */}
      <div className="bg-gray-700 p-6 rounded-lg shadow-lg">
        <h3 className="text-2xl font-bold mb-4 text-blue-300">Notarize a New File</h3>
        <p className="mb-4">Upload a file to create an immutable proof of existence on the blockchain.</p>
        <input 
          type="file" 
          onChange={handleFileChange} 
          className="mb-4 block w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700"
        />
        {fileHash && (
          <p className="text-xs text-gray-400 mb-4 break-all">File Hash (SHA-256): {fileHash}</p>
        )}
        <button
          onClick={handleNotarize}
          disabled={!fileHash || loading || (!contract && !provider)}
          className="w-full px-6 py-3 bg-blue-600 rounded-lg font-semibold hover:bg-blue-700 transition disabled:bg-gray-500"
        >
          {loading ? 'Processing...' : 'Notarize File'}
        </button>
        {message.text && (
          <p className={`mt-4 text-sm ${
            message.type === 'success' ? 'text-green-400' :
            message.type === 'error' ? 'text-red-400' : 'text-yellow-400'
          }`}>
            {message.text}
          </p>
        )}
      </div>

      {/* --- VERIFY CARD --- */}
      <div className="bg-gray-700 p-6 rounded-lg shadow-lg">
        <h3 className="text-2xl font-bold mb-4 text-green-300">Verify a File</h3>
        <p className="mb-4">Upload a file to check if it has been previously notarized.</p>
        <input 
          type="file" 
          onChange={handleVerifyFileChange} 
          className="mb-4 block w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-green-600 file:text-white hover:file:bg-green-700"
        />
        {verifyFileHash && (
          <p className="text-xs text-gray-400 mb-4 break-all">File Hash (SHA-256): {verifyFileHash}</p>
        )}
        <button
          onClick={handleVerify}
          disabled={!verifyFileHash || verifyLoading || (!contract && !provider)}
          className="w-full px-6 py-3 bg-green-600 rounded-lg font-semibold hover:bg-green-700 transition disabled:bg-gray-500"
        >
          {verifyLoading ? 'Verifying...' : 'Verify File'}
        </button>
        {verifyMessage.text && (
          <p className={`mt-4 text-sm ${
            verifyMessage.type === 'success' ? 'text-green-400' :
            verifyMessage.type === 'error' ? 'text-red-400' : 'text-yellow-400'
          }`}>
            {verifyMessage.text}
          </p>
        )}
        {verifyStatus && (
  <p className="mt-4 text-sm text-blue-300 whitespace-pre-line">{verifyStatus}</p>
)}

      </div>
    </div>
  );
}