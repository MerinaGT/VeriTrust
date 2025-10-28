// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "hardhat/console.sol";

contract LegacyPact {
    address public owner;
    address public beneficiary;
    uint256 public depositAmount;
    uint256 public lastCheckIn;

    // DEMO-FRIENDLY: Set to 60 seconds (1 minutes)
    uint256 public constant GRACE_PERIOD = 60;

    event PactCreated(
        address indexed owner,
        address indexed beneficiary,
        uint256 amount
    );
    event CheckedIn(address indexed owner);
    event Claimed(address indexed beneficiary, uint256 amount);

    // We changed this from a constructor to an initialize function
    // This is important for deploying it from our website later
    function initialize(address _beneficiary) public payable {
        require(owner == address(0), "Pact already initialized."); // Prevent re-initializing
        require(_beneficiary != msg.sender, "Cannot be your own beneficiary.");
        require(msg.value > 0, "Must deposit ETH.");

        owner = msg.sender;
        beneficiary = _beneficiary;
        depositAmount = msg.value;
        lastCheckIn = block.timestamp;

        emit PactCreated(owner, beneficiary, depositAmount);
    }

    function checkIn() public {
        require(msg.sender == owner, "Only the owner can check in.");
        lastCheckIn = block.timestamp;
        emit CheckedIn(owner);
    }

    function claimLegacy() public {
        require(msg.sender == beneficiary, "Only the beneficiary can claim.");
        require(
            block.timestamp > lastCheckIn + GRACE_PERIOD,
            "Grace period has not passed."
        );

        (bool success, ) = beneficiary.call{value: depositAmount}("");
        require(success, "Transfer failed.");

        emit Claimed(beneficiary, depositAmount);
    }

    // Helper function to see time left
    function getTimeLeft() public view returns (uint256) {
        if (owner == address(0)) return 0; // Not initialized
        if (block.timestamp > lastCheckIn + GRACE_PERIOD) {
            return 0;
        }
        return (lastCheckIn + GRACE_PERIOD) - block.timestamp;
    }
}
