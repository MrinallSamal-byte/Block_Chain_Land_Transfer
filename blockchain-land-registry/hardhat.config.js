require("@nomicfoundation/hardhat-toolbox");
require('@openzeppelin/hardhat-upgrades');
require("dotenv").config();

module.exports = {
  solidity: "0.8.26",
  paths: {
    tests: "./tests"
  },
  networks: {
    localhost: {
      url: process.env.PROVIDER_URL || "http://127.0.0.1:8545"
    }
  }
};
