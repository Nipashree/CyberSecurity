pragma solidity ^0.8.21;

contract Election {
    struct Candidate {
        uint id;
        string name;
        uint voteCount;
    }

    address public owner;  // Add this for admin control

    mapping(address => bool) public voters;
    mapping(uint => Candidate) public candidates;
    uint public candidatesCount;

    event votedEvent(uint indexed _candidateId);
    event candidateAdded(uint indexed _candidateId, string _name);  // Optional: for UI feedback

    constructor() public {  // Use constructor instead of old function Election()
        owner = msg.sender;  // Deployer is admin
        addCandidate("Alice");
        addCandidate("Bob");
        // You can add more here directly if you want defaults
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "Only admin can add candidates");
        _;
    }

    function addCandidate(string memory _name) public onlyOwner {  // Change from private to public + onlyOwner
        candidatesCount++;
        candidates[candidatesCount] = Candidate(candidatesCount, _name, 0);
        emit candidateAdded(candidatesCount, _name);
    }

    function vote(uint _candidateId) public {
        require(!voters[msg.sender], "You already voted");
        require(_candidateId > 0 && _candidateId <= candidatesCount, "Invalid candidate");

        voters[msg.sender] = true;
        candidates[_candidateId].voteCount++;

        emit votedEvent(_candidateId);
    }
}