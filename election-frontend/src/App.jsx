import React, { useEffect, useState } from 'react';
import { ethers } from 'ethers';
import Election from './contracts/Election.json';
// import './css/bootstrap.min.css';  

const App = () => {
  const [provider, setProvider] = useState(null);
  const [contract, setContract] = useState(null);
  const [account, setAccount] = useState('');
  const [candidates, setCandidates] = useState([]);
  const [votedName, setVotedName] = useState('');
  const [hasVoted, setHasVoted] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [newCandidateName, setNewCandidateName] = useState('');

  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        setAccount(accounts[0]);
        const _provider = new ethers.BrowserProvider(window.ethereum);
        setProvider(_provider);
        const network = await _provider.getNetwork();
        const chainId = network.chainId.toString();
        const contractAddr = ElectionArtifact.networks[chainId]?.address;
        if (!contractAddr) {
          alert('Contract not deployed to this network. Deploy via Truffle and try again.');
          return;
        }
        const signer = await _provider.getSigner();
        const _contract = new ethers.Contract(contractAddr, ElectionArtifact.abi, signer);
        setContract(_contract);
        await loadData(_contract, accounts[0]);
      } catch (err) {
        console.error(err);
        alert('Failed to connect wallet. Ensure MetaMask is connected to Ganache.');
      }
    } else {
      alert('Please install MetaMask to use this dApp.');
    }
  };

  const loadData = async (_contract, _account) => {
    try {
      const count = Number(await _contract.candidatesCount());
      const newCandidates = [];
      for (let i = 1; i <= count; i++) {
        const cand = await _contract.candidates(i);
        newCandidates.push({
          id: i,
          name: cand.name || cand[0],  // Handles tuple or named return
          voteCount: Number(cand.voteCount || cand[1]),
        });
      }
      setCandidates(newCandidates);
      const voted = await _contract.voters(_account);
      setHasVoted(voted);
      const owner = await _contract.owner();
      setIsOwner(owner.toLowerCase() === _account.toLowerCase());
      if (voted) {
        const votedId = Number(await _contract.votedFor(_account));
        if (votedId > 0) {
          const cand = await _contract.candidates(votedId);
          setVotedName(cand.name || cand[0]);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const vote = async (id, name) => {
    if (!contract) return;
    try {
      const tx = await contract.vote(id);
      await tx.wait();
      setVotedName(name);
      setHasVoted(true);
      await loadData(contract, account);  // Refresh vote counts
    } catch (err) {
      console.error(err);
      alert('Voting failed. You may have already voted or there was a network error.');
    }
  };

  const addCandidate = async () => {
    if (!contract || !newCandidateName) return;
    try {
      const tx = await contract.addCandidate(newCandidateName);
      await tx.wait();
      setNewCandidateName('');
      await loadData(contract, account);  // Refresh list
    } catch (err) {
      console.error(err);
      alert('Failed to add candidate. Ensure you are the owner.');
    }
  };

  useEffect(() => {
    // Auto-connect if wallet is already authorized
    if (window.ethereum) {
      window.ethereum.request({ method: 'eth_accounts' }).then(accounts => {
        if (accounts.length > 0) {
          connectWallet();
        }
      });
    }
  }, []);

  return (
    <div style={{ backgroundColor: '#1a1a1a', color: 'white', padding: '20px', minHeight: '100vh', fontFamily: 'Arial, sans-serif' }}>
      <h1 style={{ fontSize: '3rem', marginBottom: '2rem' }}>Election </h1>
      {account ? (
        <>
          <p style={{ fontSize: '1.2rem' }}>Status: Connected ✅</p>
          <p style={{ fontSize: '1.2rem' }}>Account: {account}</p>
          {votedName && <p style={{ fontSize: '1.2rem' }}>Candidate: {votedName}</p>}
          <h2 style={{ marginTop: '2rem' }}>Candidates</h2>
          {candidates.length > 0 ? (
            candidates.map((cand) => (
              <div key={cand.id} style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>
                {cand.name} - Votes: {cand.voteCount}
                {!hasVoted && (
                  <button
                    className="btn btn-primary btn-sm"
                    style={{ marginLeft: '1rem' }}
                    onClick={() => vote(cand.id, cand.name)}
                  >
                    Vote
                  </button>
                )}
              </div>
            ))
          ) : (
            <p>No candidates available. Add them via the contract if you're the admin.</p>
          )}
          {hasVoted && !votedName && <p>You have voted, but the candidate name is not tracked in this session.</p>}
          {isOwner && (
            <div style={{ marginTop: '2rem' }}>
              <h3>Add New Candidate (Admin Only)</h3>
              <input
                type="text"
                placeholder="Candidate Name"
                value={newCandidateName}
                onChange={(e) => setNewCandidateName(e.target.value)}
                style={{ padding: '0.5rem', marginRight: '1rem', backgroundColor: '#333', color: 'white', border: '1px solid #555' }}
              />
              <button
                className="btn btn-warning"
                onClick={addCandidate}
              >
                Add Candidate
              </button>
            </div>
          )}
        </>
      ) : (
        <button className="btn btn-success" onClick={connectWallet}>
          Connect Wallet
        </button>
      )}
    </div>
  );
};

export default App;