// SPDX-License-Identifier: MIT

pragma solidity ^0.8.19;

// This imports a tool from Hardhat to help with debugging
import "hardhat/console.sol";

contract VeriTrustRegistry {
    // This is the "owner" from your Project 2 idea
    address public collegeAdmin;

    enum RecordType {
        Public,
        Certificate
    }

    struct Record {
        bool exists;
        address issuer; // The wallet that created it
        uint256 timestamp; // When it was created
        RecordType rType; // Is it a Public file or a Certificate?
        string studentName; // Extra flair for the demo!
    }

    mapping(bytes32 => Record) public records;

    event RecordCreated(
        address indexed issuer,
        bytes32 indexed fileHash,
        RecordType rType
    );

    constructor() {
        collegeAdmin = msg.sender; // The person who deploys this contract is the "College"
        console.log("VeriTrustRegistry deployed by:", msg.sender);
    }

    // --- Project 1: "Timestamp" Function ---
    // Anyone can call this
    function notarizePublic(bytes32 fileHash) public {
        require(!records[fileHash].exists, "File already notarized.");

        records[fileHash] = Record({
            exists: true,
            issuer: msg.sender,
            timestamp: block.timestamp,
            rType: RecordType.Public,
            studentName: "" // Not used for public
        });

        emit RecordCreated(msg.sender, fileHash, RecordType.Public);
    }

    // --- Project 2: "VeriChain" Function ---
    // Only the "College" can call this
    function issueCertificate(
        bytes32 fileHash,
        address student,
        string memory _studentName
    ) public {
        require(
            msg.sender == collegeAdmin,
            "Only admin can issue certificates."
        );
        require(!records[fileHash].exists, "Certificate already issued.");

        records[fileHash] = Record({
            exists: true,
            issuer: student, // We store the student's address
            timestamp: block.timestamp,
            rType: RecordType.Certificate,
            studentName: _studentName
        });

        emit RecordCreated(student, fileHash, RecordType.Certificate);
    }

    // --- Universal "Verify" Function ---
    // One function to check both
    // --- Public getter for records (explicit getRecord function) ---
    function getRecord(
        bytes32 fileHash
    )
        public
        view
        returns (
            bool exists,
            address issuer,
            uint256 timestamp,
            RecordType rType,
            string memory studentName
        )
    {
        Record memory r = records[fileHash];
        return (r.exists, r.issuer, r.timestamp, r.rType, r.studentName);
    }
}
