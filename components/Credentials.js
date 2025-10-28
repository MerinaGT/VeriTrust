import { useState, useEffect } from 'react';
import { ethers, isAddress } from 'ethers'; // Import utils for address check
import CryptoJS from 'crypto-js';
import { REGISTRY_CONTRACT_ADDRESS, REGISTRY_ABI } from '../constants'; // Use the same constants

// Helper to calculate hash (same as in Notary.js)
const calculateHash = (fileToHash) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target.result;
        const hash = CryptoJS.SHA256(CryptoJS.lib.WordArray.create(data));
        const hashString = '0x' + hash.toString(CryptoJS.enc.Hex);
        resolve(hashString);
      } catch (err) { reject(err); }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsArrayBuffer(fileToHash);
  });
};

// Helper function to format address (can be moved to a utils file later)
const formatAddress = (addr) => {
    if (!addr) return '';
    return `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;
};


export default function Credentials({ contract, provider, account }) {
  // --- State Variables ---
  const [isAdmin, setIsAdmin] = useState(false);
  const [collegeAdminAddress, setCollegeAdminAddress] = useState('');

  // Verification State
  const [verifyFile, setVerifyFile] = useState(null);
  const [verifyFileHash, setVerifyFileHash] = useState(null);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState({ type: '', text: '' });

  // Issuing State (Admin only)
  const [issueFile, setIssueFile] = useState(null);
  const [issueFileHash, setIssueFileHash] = useState(null);
  const [studentAddress, setStudentAddress] = useState('');
  const [studentName, setStudentName] = useState('');
  const [issueLoading, setIssueLoading] = useState(false);
  const [issueMessage, setIssueMessage] = useState({ type: '', text: '' });

  // --- Effect to Check if Connected User is Admin ---
  useEffect(() => {
    const checkAdminStatus = async () => {
      // Need provider or contract to read admin address
      if ((provider || contract) && account) {
        try {
          // Use provider for read-only if available, otherwise use connected contract
        //   const readContract = provider ? new ethers.Contract(REGISTRY_CONTRACT_ADDRESS, REGISTRY_ABI, provider) : contract;
        //   // Ensure readContract is valid before calling
        //   if (readContract && readContract.collegeAdmin) {
        //     const adminAddr = await readContract.collegeAdmin();
        //     setCollegeAdminAddress(adminAddr);
        //     setIsAdmin(account.toLowerCase() === adminAddr.toLowerCase());
        //   } else {
        //      console.warn("Contract not fully initialized for admin check.");
        //      setIsAdmin(false);
        //   }
        // Need the provider to read the admin address
 if (!provider) {
     console.warn("Provider not available yet for admin check.");
     setIsAdmin(false);
     return; // Exit if provider isn't ready
 }
 // Create a read-only contract instance using the provider
 const readContract = new ethers.Contract(REGISTRY_CONTRACT_ADDRESS, REGISTRY_ABI, provider);

 const adminAddr = await readContract.collegeAdmin();
 setCollegeAdminAddress(adminAddr); // Keep this line
 setIsAdmin(account.toLowerCase() === adminAddr.toLowerCase()); // Keep this line
        } catch (error) {
          console.error("Error fetching admin address:", error);
          setIsAdmin(false); // Assume not admin if error
        }
      } else {
        setIsAdmin(false); // Not admin if not connected or contract/provider unavailable
      }
    };
    checkAdminStatus();
  }, [contract, provider, account]); // Re-run when contract, provider or account changes


  // --- Handle File Uploads ---
  const handleVerifyFileChange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setVerifyFile(f);
    setVerifyMessage({ type: '', text: '' }); // Clear previous message
    setVerifyFileHash(null); // Clear previous hash
    setVerifyLoading(true);
    try {
      const hash = await calculateHash(f);
      setVerifyFileHash(hash);
    } catch (err) { setVerifyMessage({ type: 'error', text: 'Error calculating hash.' }); }
    setVerifyLoading(false);
  };

  const handleIssueFileChange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setIssueFile(f);
    setIssueMessage({ type: '', text: '' }); // Clear previous message
    setIssueFileHash(null); // Clear previous hash
    setIssueLoading(true);
    try {
      const hash = await calculateHash(f);
      setIssueFileHash(hash);
    } catch (err) { setIssueMessage({ type: 'error', text: 'Error calculating hash.' }); }
    setIssueLoading(false);
  };


  // --- Smart Contract Functions ---

  // 1. Verify Certificate (Read-Only, similar to Notary)
  const handleVerifyCertificate = async () => {
    if (!provider && !contract) { // Need at least a provider
       setVerifyMessage({ type: 'error', text: 'Please connect wallet first.' });
       return;
    }
    if (!verifyFileHash) {
         setVerifyMessage({ type: 'error', text: 'Please upload a file to verify.' });
         return;
    }


    setVerifyLoading(true);
    setVerifyMessage({ type: '', text: 'Checking blockchain...' });

    try {
        // Use provider for read-only if available, otherwise use connected contract's provider
        const readProvider = provider || (contract ? contract.provider : null);
        if (!readProvider){
            throw new Error("Cannot read from blockchain - provider not available.");
        }
        const readContract = new ethers.Contract(REGISTRY_CONTRACT_ADDRESS, REGISTRY_ABI, readProvider);

        const record = await readContract.getRecord(verifyFileHash);

        // Normalize return value (ethers v6 returns struct, v5 might return array)
        let exists, issuer, timestamp, rType, studentNameStr;
        if(Array.isArray(record)) {
            [exists, issuer, timestamp, rType, studentNameStr] = record;
        } else {
            ({exists, issuer, timestamp, rType, studentName: studentNameStr} = record);
        }
        // Ensure timestamp is a JS number
        const tsNumber = Number(timestamp);


        if (exists === false) {
            setVerifyMessage({ type: 'error', text: 'This certificate has NOT been issued.' });
        } else {
            // Check if it's a certificate record (rType == 1)
            if (Number(rType) === 1) { // Enum Certificate is 1
                const date = new Date(tsNumber * 1000).toLocaleString();
                setVerifyMessage({
                    type: 'success',
                    text: `✅ VERIFIED! Certificate for '${studentNameStr}' (issued to ${issuer}) was issued on ${date}.`
                });
            } else {
                setVerifyMessage({ type: 'error', text: 'This file is a public notary record, not a certificate.' });
            }
        }
    } catch (error) {
        console.error("Verification Error:", error);
        setVerifyMessage({ type: 'error', text: error.reason || 'Error fetching record.' });
    }
    setVerifyLoading(false);
  };

  // 2. Issue Certificate (Write Transaction, Admin only)
  const handleIssueCertificate = async () => {
    if (!contract) { // Need contract with signer
         setIssueMessage({ type: 'error', text: 'Please connect admin wallet first.' });
         return;
    }
    if (!issueFileHash || !studentAddress || !studentName) {
         setIssueMessage({ type: 'error', text: 'Please fill all fields and upload file.' });
         return;
    }
    // Use ethers.isAddress for v6
    if (!isAddress(studentAddress)) {
         setIssueMessage({ type: 'error', text: 'Invalid student wallet address.' });
         return;
    }

    setIssueLoading(true);
    setIssueMessage({ type: '', text: 'Sending transaction to MetaMask...' });

    try {
      const tx = await contract.issueCertificate(issueFileHash, studentAddress, studentName);
      setIssueMessage({ type: 'info', text: 'Waiting for transaction to be mined...' });

      await tx.wait(); // Wait for 1 block confirmation

      setIssueMessage({ type: 'success', text: `Success! Certificate issued in transaction: ${tx.hash}` });
      // Clear form
      setIssueFile(null);
      // Manually reset file input visually (requires adding a key prop to the input)
      document.getElementById('certFile').value = '';
      setIssueFileHash(null);
      setStudentAddress('');
      setStudentName('');

    } catch (error) {
      console.error("Issuing Error:", error);
      // Try to get the revert reason
      let reason = 'Transaction failed.';
      if (error.reason) {
          reason = error.reason;
      } else if (error.data && error.data.message) {
          reason = error.data.message;
      } else if (error.message) {
          reason = error.message;
      }
       // Check common reasons
       if (reason.includes("Only admin can issue")) {
           reason = "Transaction failed. Only the College Admin can issue certificates.";
       } else if (reason.includes("Certificate already issued")) {
            reason = "Transaction failed. This exact certificate file has already been issued.";
       }

      setIssueMessage({ type: 'error', text: reason });
    }
    setIssueLoading(false);
  };


  // --- Render UI ---
  return (
    <div>
      {/* --- VERIFY CARD (Public) --- */}
      <div className="bg-gray-700 p-6 rounded-lg shadow-lg mb-8">
        <h3 className="text-2xl font-bold mb-4 text-green-300">Verify Academic Certificate</h3>
        <p className="mb-4">Upload a certificate file (e.g., PDF) to check its validity on the blockchain.</p>
        <input
          type="file"
          onChange={handleVerifyFileChange}
          className="mb-4 block w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-green-600 file:text-white hover:file:bg-green-700"
          // Add a key prop tied to the file state to allow resetting
          key={verifyFile ? verifyFile.name + verifyFile.lastModified : 'verify-file-input'}
        />
        {verifyFileHash && (
          <p className="text-xs text-gray-400 mb-4 break-all">File Hash (SHA-256): {verifyFileHash}</p>
        )}
        <button
          onClick={handleVerifyCertificate}
          disabled={!verifyFileHash || verifyLoading}
          className="w-full px-6 py-3 bg-green-600 rounded-lg font-semibold hover:bg-green-700 transition disabled:bg-gray-500"
        >
          {verifyLoading ? 'Verifying...' : 'Verify Certificate'}
        </button>
        {verifyMessage.text && (
          <p className={`mt-4 text-sm ${
            verifyMessage.type === 'success' ? 'text-green-400' :
            verifyMessage.type === 'error' ? 'text-red-400' : 'text-yellow-400'
          }`}>
            {verifyMessage.text}
          </p>
        )}
      </div>

      {/* --- ADMIN PANEL (Conditional) --- */}
      {isAdmin && (
        <div className="bg-gray-800 border border-blue-500 p-6 rounded-lg shadow-lg">
          <h3 className="text-2xl font-bold mb-4 text-blue-300">Admin Panel: Issue New Certificate</h3>
          <p className="mb-4 text-sm text-gray-400">Connected as College Admin ({formatAddress(account)}).</p>

          <div className="space-y-4">
            <div>
              <label htmlFor="studentAddress" className="block text-sm font-medium text-gray-300 mb-1">Student Wallet Address:</label>
              <input
                type="text"
                id="studentAddress"
                value={studentAddress}
                onChange={(e) => setStudentAddress(e.target.value)}
                placeholder="0x..."
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label htmlFor="studentName" className="block text-sm font-medium text-gray-300 mb-1">Student Full Name:</label>
              <input
                type="text"
                id="studentName"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="e.g., John Doe"
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
             <div>
              <label htmlFor="certFile" className="block text-sm font-medium text-gray-300 mb-1">Certificate File (PDF, etc.):</label>
              <input
                type="file"
                id="certFile" // Added ID here
                onChange={handleIssueFileChange}
                className="block w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700"
                 // Add a key prop tied to the file state to allow resetting
                key={issueFile ? issueFile.name + issueFile.lastModified : 'issue-file-input'}
              />
               {issueFileHash && (
                <p className="text-xs text-gray-400 mt-2 break-all">File Hash (SHA-256): {issueFileHash}</p>
              )}
             </div>
          </div>

          <button
            onClick={handleIssueCertificate}
            disabled={!issueFileHash || !studentAddress || !studentName || issueLoading}
            className="mt-6 w-full px-6 py-3 bg-blue-600 rounded-lg font-semibold hover:bg-blue-700 transition disabled:bg-gray-500"
          >
            {issueLoading ? 'Processing...' : 'Issue Certificate'}
          </button>
          {issueMessage.text && (
            <p className={`mt-4 text-sm ${
              issueMessage.type === 'success' ? 'text-green-400' :
              issueMessage.type === 'error' ? 'text-red-400' : 'text-yellow-400'
            }`}>
              {issueMessage.text}
            </p>
          )}
        </div>
      )}

      {/* Show message if connected but not admin */}
      {account && !isAdmin && collegeAdminAddress && (
         <p className="text-center text-sm text-yellow-400 mt-4">
             Only the College Admin ({formatAddress(collegeAdminAddress)}) can issue new certificates.
        </p>
      )}

    </div>
  );
}