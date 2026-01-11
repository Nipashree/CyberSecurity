App = {
  web3Provider: null,
  contracts: {},
  account: null,

  // Entry point
  init: function () {
    return App.initWeb3();
  },

  // -------------------------------
  // 1️⃣ Web3 & MetaMask Connection
  // -------------------------------
  initWeb3: async function () {
    if (window.ethereum) {
      App.web3Provider = window.ethereum;
      web3 = new Web3(window.ethereum);

      try {
        // 🔑 Force MetaMask popup
        await window.ethereum.request({ method: "eth_requestAccounts" });
      } catch (error) {
        alert("MetaMask access denied");
        return;
      }

    } else {
      alert("MetaMask not detected. Please install MetaMask.");
      return;
    }

    return App.initContract();
  },

  // -------------------------------
  // 2️⃣ Load Contract ABI
  // -------------------------------
  initContract: function () {
    $.getJSON("Election.json", function (election) {
      App.contracts.Election = TruffleContract(election);
      App.contracts.Election.setProvider(App.web3Provider);

      return App.render();
    });
  },

  // -------------------------------
  // 3️⃣ Render UI + Load Candidates
  // -------------------------------
render: async function () {
  const loader = $("#loader");
  const content = $("#content");

  loader.show();
  content.hide();

  try {
    console.log("STEP 1: render started");

    // ✅ SAFE MetaMask account fetch
    const accounts = await window.ethereum.request({
      method: "eth_accounts"
    });

    if (!accounts || accounts.length === 0) {
      alert("MetaMask not connected. Please connect MetaMask.");
      loader.hide();
      return;
    }

    App.account = accounts[0];
    console.log("STEP 2: account =", App.account);

    $("#accountAddress").html("Your Account: " + App.account);

    const electionInstance = await App.contracts.Election.deployed();
    console.log("STEP 3: contract loaded");

    const candidatesCount = await electionInstance.candidatesCount();
    console.log("STEP 4: candidatesCount =", candidatesCount.toString());

    const candidatesResults = $("#candidatesResults");
    const candidatesSelect = $("#candidatesSelect");

    candidatesResults.empty();
    candidatesSelect.empty();

    for (let i = 1; i <= candidatesCount; i++) {
      const candidate = await electionInstance.candidates(i);

      const id = candidate[0];
      const name = candidate[1];
      const voteCount = candidate[2];

      const row =
        "<tr>" +
        "<td>" + id + "</td>" +
        "<td>" + name + "</td>" +
        "<td>" + voteCount + "</td>" +
        "</tr>";

      candidatesResults.append(row);

      const option =
        "<option value='" + id + "'>" + name + "</option>";

      candidatesSelect.append(option);
    }

    const hasVoted = await electionInstance.voters(App.account);
    if (hasVoted) {
      $("form").hide();
    }

    loader.hide();
    content.show();
    console.log("STEP 5: render finished");

  } catch (error) {
    console.error("RENDER ERROR:", error);
    loader.hide();
  }
},


  // -------------------------------
  // 4️⃣ Cast Vote
  // -------------------------------
  castVote: async function () {
    const candidateId = $("#candidatesSelect").val();
    const electionInstance = await App.contracts.Election.deployed();

    $("#content").hide();
    $("#loader").show();

    await electionInstance.vote(candidateId, { from: App.account });

    // Reload results after voting
    await App.render();
  }
};

// -------------------------------
// 5️⃣ Start App on Page Load
// -------------------------------
$(window).on("load", function () {
  App.init();
});
