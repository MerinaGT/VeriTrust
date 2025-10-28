import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { LEGACYPACT_ABI } from '../constants'; // Get the ABI

// --- PASTE THE DEPLOYED PACT ADDRESS HERE ---
const DEMO_PACT_ADDRESS = "0x1E1e0072B07468e69FD38f2920A2A8bD35Cff94E"; // Replace with your deployed address
// --- END PACT ADDRESS ---

// Helper function to format address
const formatAddress = (addr) => {
    if (!addr) return '';
    return `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;
};

export default function LegacyPact({ provider, account }) {
  const [pactContract, setPactContract] = useState(null);
  const [pactDetails, setPactDetails] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);
  const [isOwner, setIsOwner] = useState(false);
  const [isBeneficiary, setIsBeneficiary] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [timerInterval, setTimerInterval] = useState(null);


  // Function to fetch pact details
  const fetchPactDetails = useCallback(async () => {
      if (!provider) return; // Need provider to read details

      try {
          setLoading(true);
          // Create a read-only instance first
          const readOnlyPactContract = new ethers.Contract(DEMO_PACT_ADDRESS, LEGACYPACT_ABI, provider);

          // Fetch all details in parallel
          const [owner, beneficiary, depositAmount, lastCheckIn, gracePeriod, fetchedTimeLeft] = await Promise.all([
              readOnlyPactContract.owner(),
              readOnlyPactContract.beneficiary(),
              readOnlyPactContract.depositAmount(),
              readOnlyPactContract.lastCheckIn(),
              readOnlyPactContract.GRACE_PERIOD(),
              readOnlyPactContract.getTimeLeft() // Use the contract's function
          ]);

          const details = {
              owner,
              beneficiary,
              depositAmount: ethers.formatEther(depositAmount), // Format to ETH string
              lastCheckIn: new Date(Number(lastCheckIn) * 1000).toLocaleString(),
              gracePeriod: Number(gracePeriod),
          };
          setPactDetails(details);
          setTimeLeft(Number(fetchedTimeLeft)); // Set initial time left

          // Check roles based on fetched details
          if (account) {
             setIsOwner(account.toLowerCase() === owner.toLowerCase());
             setIsBeneficiary(account.toLowerCase() === beneficiary.toLowerCase());
          } else {
             setIsOwner(false);
             setIsBeneficiary(false);
          }

          setMessage({ type: '', text: '' }); // Clear any previous errors on success

      } catch (error) {
          console.error("Error fetching pact details:", error);
          setMessage({ type: 'error', text: 'Could not load pact details. Is the address correct?' });
          setPactDetails(null); // Clear details on error
          setTimeLeft(null);
      } finally {
          setLoading(false);
      }
  }, [provider, account]); // Dependencies for useCallback


  // Effect to fetch details when provider/account changes
  useEffect(() => {
      if (provider && DEMO_PACT_ADDRESS) {
          fetchPactDetails();
      } else {
          // Clear state if provider disconnects
          setPactDetails(null);
          setTimeLeft(null);
          setIsOwner(false);
          setIsBeneficiary(false);
      }
  }, [provider, account, fetchPactDetails]);


   // Effect to set up the countdown timer
   useEffect(() => {
        // Clear any existing interval when timeLeft changes or component unmounts
        if (timerInterval) {
            clearInterval(timerInterval);
            setTimerInterval(null);
        }

        // Only start if timeLeft is a positive number
        if (timeLeft !== null && timeLeft > 0) {
            const intervalId = setInterval(() => {
                setTimeLeft((prevTime) => {
                    if (prevTime <= 1) {
                        clearInterval(intervalId); // Stop timer when it reaches 0
                        return 0;
                    }
                    return prevTime - 1; // Decrement time
                });
            }, 1000); // Update every second
            setTimerInterval(intervalId); // Store interval ID
        }

        // Cleanup function to clear interval on unmount or when timeLeft becomes 0/null
        return () => {
            if (timerInterval) {
                clearInterval(timerInterval);
            }
        };
   // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [timeLeft]); // Rerun effect when timeLeft changes

  // --- Smart Contract Functions (Write) ---

  // 1. Check In (Owner only)
//   const handleCheckIn = async () => {
//       if (!contract || !isOwner) return; // Need contract with signer, must be owner

//       setLoading(true);
//       setMessage({ type: '', text: 'Sending Check-in transaction...' });
//       try {
//           // Get pact contract instance connected to the signer
//           const pactSignerContract = new ethers.Contract(DEMO_PACT_ADDRESS, LEGACYPACT_ABI, await provider.getSigner());

//           const tx = await pactSignerContract.checkIn();
//           setMessage({ type: 'info', text: 'Waiting for Check-in confirmation...' });
//           await tx.wait();
//           setMessage({ type: 'success', text: `Checked In Successfully! Transaction: ${tx.hash}` });
//           // Re-fetch details to update lastCheckIn time and timer
//           fetchPactDetails();
//       } catch (error) {
//           console.error("Check-in error:", error);
//           setMessage({ type: 'error', text: error.reason || 'Check-in failed.' });
//       }
//       setLoading(false);
//   };
// 1. Check In (Owner only)
const handleCheckIn = async () => {
    // Need provider to get signer, must be owner, account must be connected
    if (!provider || !isOwner || !account) {
         setMessage({ type: 'error', text: 'Please connect owner wallet first.' });
         return;
    }

    setLoading(true);
    setMessage({ type: '', text: 'Sending Check-in transaction...' });
    try {
        // Get signer from provider
        const signer = await provider.getSigner();
        // Create pact contract instance connected to the signer
        const pactSignerContract = new ethers.Contract(DEMO_PACT_ADDRESS, LEGACYPACT_ABI, signer);

        const tx = await pactSignerContract.checkIn();
        setMessage({ type: 'info', text: 'Waiting for Check-in confirmation...' });
        await tx.wait();
        setMessage({ type: 'success', text: `Checked In Successfully! Transaction: ${tx.hash}` });
        // Re-fetch details to update lastCheckIn time and timer
        fetchPactDetails(); // Ensure fetchPactDetails is defined correctly above
    } catch (error) {
        console.error("Check-in error:", error);
        setMessage({ type: 'error', text: error.reason || 'Check-in failed.' });
    }
    setLoading(false);
};

  // 2. Claim Legacy (Beneficiary only, after time expires)
//   const handleClaimLegacy = async () => {
//       if (!contract || !isBeneficiary || timeLeft === null || timeLeft > 0) return; // Need contract with signer, must be beneficiary, time must be up

//       setLoading(true);
//       setMessage({ type: '', text: 'Sending Claim transaction...' });
//       try {
//           // Get pact contract instance connected to the signer
//            const pactSignerContract = new ethers.Contract(DEMO_PACT_ADDRESS, LEGACYPACT_ABI, await provider.getSigner());

//           const tx = await pactSignerContract.claimLegacy();
//           setMessage({ type: 'info', text: 'Waiting for Claim confirmation...' });
//           await tx.wait();
//           setMessage({ type: 'success', text: `Legacy Claimed Successfully! Funds transferred. Transaction: ${tx.hash}` });
//            // Re-fetch details (deposit should be 0, owner/beneficiary might be cleared depending on contract logic)
//           fetchPactDetails();
//       } catch (error) {
//           console.error("Claim error:", error);
//            setMessage({ type: 'error', text: error.reason || 'Claim failed. Has the grace period passed?' });
//       }
//       setLoading(false);
//   };
// 2. Claim Legacy (Beneficiary only, after time expires)
const handleClaimLegacy = async () => {
    // Need provider to get signer, must be beneficiary, account must be connected, time must be up
    if (!provider || !isBeneficiary || !account || timeLeft === null || timeLeft > 0) {
         setMessage({ type: 'error', text: 'Cannot claim yet. Ensure you are connected as beneficiary and grace period has passed.' });
         return;
    }


    setLoading(true);
    setMessage({ type: '', text: 'Sending Claim transaction...' });
    try {
        // Get signer from provider
        const signer = await provider.getSigner();
        // Create pact contract instance connected to the signer
         const pactSignerContract = new ethers.Contract(DEMO_PACT_ADDRESS, LEGACYPACT_ABI, signer);

        const tx = await pactSignerContract.claimLegacy();
        setMessage({ type: 'info', text: 'Waiting for Claim confirmation...' });
        await tx.wait();
        setMessage({ type: 'success', text: `Legacy Claimed Successfully! Funds transferred. Transaction: ${tx.hash}` });
         // Re-fetch details (deposit should be 0)
        fetchPactDetails(); // Ensure fetchPactDetails is defined correctly above
    } catch (error) {
        console.error("Claim error:", error);
         setMessage({ type: 'error', text: error.reason || 'Claim failed. Has the grace period passed?' });
    }
    setLoading(false);
};

  // --- Render UI ---
  return (
    <div className="bg-gray-800 p-6 rounded-lg shadow-lg max-w-2xl mx-auto">
        <h3 className="text-2xl font-bold mb-6 text-center text-purple-300">Legacy Pact Details</h3>

        {loading && !pactDetails && <p className="text-center text-yellow-400">Loading pact details...</p>}
        {!provider && <p className="text-center text-red-400">Please connect your wallet to interact with the pact.</p>}
        {provider && !pactDetails && !loading && <p className="text-center text-red-400">Could not load pact details. Check contract address and network.</p>}

        {pactDetails && (
            <div className="space-y-4 mb-6 text-gray-300">
                <DetailRow label="Pact Contract Address:" value={formatAddress(DEMO_PACT_ADDRESS)} />
                <DetailRow label="Owner:" value={formatAddress(pactDetails.owner)} isUser={isOwner} />
                <DetailRow label="Beneficiary:" value={formatAddress(pactDetails.beneficiary)} isUser={isBeneficiary} />
                <DetailRow label="Deposited Amount:" value={`${pactDetails.depositAmount} SepoliaETH`} />
                <DetailRow label="Last Check-in:" value={pactDetails.lastCheckIn} />
                <DetailRow label="Grace Period:" value={`${pactDetails.gracePeriod} seconds`} />
                <DetailRow
                    label="Time Left to Claim:"
                    value={timeLeft === null ? 'Loading...' : timeLeft > 0 ? `${timeLeft} seconds` : 'Grace period expired!'}
                    highlight={timeLeft === 0}
                />
            </div>
        )}

         {/* Action Buttons - Conditionally Rendered */}
         <div className="space-y-4">
            {isOwner && pactDetails && (
                <button
                    onClick={handleCheckIn}
                    disabled={loading}
                    className="w-full px-6 py-3 bg-blue-600 rounded-lg font-semibold hover:bg-blue-700 transition disabled:bg-gray-500"
                >
                    {loading ? 'Processing...' : 'Check In (Reset Timer)'}
                </button>
            )}

            {isBeneficiary && pactDetails && (
                 <button
                    onClick={handleClaimLegacy}
                    // Disable if time is left OR if loading
                    disabled={timeLeft === null || timeLeft > 0 || loading}
                    className="w-full px-6 py-3 bg-green-600 rounded-lg font-semibold hover:bg-green-700 transition disabled:bg-gray-500 disabled:cursor-not-allowed"
                >
                    {loading ? 'Processing...' : (timeLeft !== null && timeLeft > 0 ? `Claim Legacy (Wait ${timeLeft}s)` : 'Claim Legacy Now')}
                </button>
            )}

             {/* Message Area */}
            {message.text && (
                <p className={`text-center text-sm ${
                    message.type === 'success' ? 'text-green-400' :
                    message.type === 'error' ? 'text-red-400' : 'text-yellow-400'
                }`}>
                    {message.text}
                </p>
            )}
        </div>

        {!isOwner && !isBeneficiary && account && pactDetails && (
             <p className="text-center text-sm text-gray-400 mt-4">You are not the owner or beneficiary of this pact.</p>
        )}
    </div>
  );
}

// Helper component for displaying details
function DetailRow({ label, value, isUser = false, highlight = false }) {
    return (
        <div className="flex justify-between border-b border-gray-700 pb-2">
            <span className="font-medium text-gray-400">{label}</span>
            <span className={`font-mono ${isUser ? 'text-yellow-400 font-bold' : ''} ${highlight ? 'text-red-400 font-bold animate-pulse' : ''}`}>{value}</span>
        </div>
    );
}