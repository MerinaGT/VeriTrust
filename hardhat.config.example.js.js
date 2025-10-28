require("@nomicfoundation/hardhat-toolbox");


const ALCHEMY_HTTPS_URL = "YOUR_ALCHEMY_SEPOLIA_HTTPS_URL_HERE";
const METAMASK_PRIVATE_KEY = "YOUR_METAMASK_PRIVATE_KEY_HERE";



/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: "0.8.19", // Make sure this matches your contract pragma
  networks: {
    sepolia: {
      url: ALCHEMY_HTTPS_URL,
      accounts: [METAMASK_PRIVATE_KEY]
    }
  }
};