// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./TitleRegistryV2.sol";

contract TitleRegistryV3Mock is TitleRegistryV2 {
    function version() external pure returns (string memory) {
        return "v3";
    }
}
