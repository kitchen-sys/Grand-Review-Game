import { Game } from './Game.js'
import { initializeUI } from './UI.js'

// Game configuration constants
const MAX_TURN_LIMIT = 80;
const TURN_INTERVAL_MS = 2500;
const QUIZ_INTERVAL = 10;

$(function(){
  const game = new Game();
  window.game = game; // Make game accessible for replay controls
  game.generateRandomMap();

  // Initialize UI handlers
  initializeUI();

  // --- Faction Select ---
  const factionSelectOverlay = document.getElementById('factionSelectOverlay');
  const factionButtons = document.querySelectorAll('.faction-btn');
  let selectedFaction = -1;

  factionButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      selectedFaction = parseInt(btn.dataset.faction, 10);
      game.board.playerFaction = selectedFaction;
      factionSelectOverlay.style.display = 'none';
      startBattleButton.disabled = false;
    });
  });

  // --- Quiz Placeholder ---
  function showQuizPlaceholder(turnNumber) {
    return new Promise(resolve => {
      const modal = document.getElementById('quizPlaceholderModal');
      const continueBtn = document.getElementById('quizContinueBtn');
      const turnDisplay = document.getElementById('quizTurnDisplay');
      turnDisplay.textContent = turnNumber;
      modal.style.display = 'flex';
      continueBtn.onclick = () => {
        modal.style.display = 'none';
        resolve({ score: 0, answers: [] });
      };
    });
  }

  // --- Map Controls ---
  var mapNumberInput = document.getElementById('mapNumberInput');
  var changeMapButton = document.getElementById('changeMapButton');
  changeMapButton.onclick = function() {
    var mapNumber = mapNumberInput.value;
    mapNumber = mapNumber.replace(/\D/g,'');
    if (mapNumber.length > 6) {
      mapNumber = mapNumber.substring(0, 6);
    }
    if (mapNumber == "") {
      mapNumber = Math.floor(Math.random() * 999999);
    } else {
      mapNumber = parseInt(mapNumber, 10);
    }
    game.generateNewMap(mapNumber);
    // Re-show faction select when map changes
    factionSelectOverlay.style.display = 'flex';
    selectedFaction = -1;
    startBattleButton.disabled = true;
  };

  var randomMapButton = document.getElementById('randomMapButton');
  randomMapButton.onclick = function() {
    game.generateRandomMap();
    // Re-show faction select when map changes
    factionSelectOverlay.style.display = 'flex';
    selectedFaction = -1;
    startBattleButton.disabled = true;
  };

  // --- Start Battle with Async Loop ---
  var startBattleButton = document.getElementById('startBattleButton');
  startBattleButton.disabled = true; // Disabled until faction selected
  startBattleButton.onclick = function() {
    if (game.isVictory()) {
      game.generateNewMap(game.mapNumber);
    }

    if (selectedFaction < 0) {
      factionSelectOverlay.style.display = 'flex';
      return;
    }

    mapNumberInput.value = game.mapNumber;
    mapNumberInput.disabled = true;
    changeMapButton.disabled = true;
    randomMapButton.disabled = true;
    startBattleButton.disabled = true;

    game.state = 'PLAYING';

    async function gameLoop() {
      game.runTurn();

      if (game.isVictory() || game.turns >= MAX_TURN_LIMIT) {
        game.state = 'ENDED';
        mapNumberInput.disabled = false;
        changeMapButton.disabled = false;
        randomMapButton.disabled = false;
        startBattleButton.disabled = false;
        game.replay.enable(game.board);
        return;
      }

      // Quiz trigger: every QUIZ_INTERVAL turns
      if (game.turns > 0 && game.turns % QUIZ_INTERVAL === 0) {
        game.state = 'QUIZ_PENDING';
        console.log(`Quiz triggered at turn ${game.turns}`);
        game.state = 'QUIZ_ACTIVE';
        const result = await showQuizPlaceholder(game.turns);
        game.state = 'BUFF_APPLYING';
        // Phase 4 will apply buffs here using result.score
        game.state = 'PLAYING';
      }

      setTimeout(gameLoop, TURN_INTERVAL_MS);
    }

    gameLoop();
  };

  // Show faction select on initial load
  factionSelectOverlay.style.display = 'flex';
});
