const collectionModal = document.getElementById("collection");
const inspectModal = document.getElementById("inspect-pokemon");
const openCollection = document.getElementById("open-collection-button");
const searchBar = document.getElementById("search-collection");
const captureDialog = document.getElementById("capture-dialog");
const captureImage = document.getElementById("capture-image");
const hintStr = document.getElementById("hint-paragraph");
const errorStr = document.getElementById("error-message");
const escapeImage = document.getElementById("escape-image");
const collectionCount = document.getElementById("collection-count");
const collectionRemaining = document.getElementById("collection-remaining");
const collectionPercentage = document.getElementById("collection-percentage");
const collectionProgressBar = document.getElementById(
  "collection-progress-bar",
);
let pokemonSpecies = [];
const closeCollectionButton = document.getElementById(
  "close-collection-button",
);
const closeInspectButton = document.getElementById("close-inspect-button");
closeInspectButton.addEventListener("click", () => {
  inspectModal.close();
});
const pokemonDetailsContainer = document.getElementById(
  "pokemon-details-container",
);

const url = "https://pokeapi.co/api/v2";
const generationOrder = [
  "generation-ix",
  "generation-viii",
  "generation-vii",
  "generation-vi",
  "generation-v",
  "generation-iv",
  "generation-iii",
  "generation-ii",
  "generation-i",
];
let gameState = "waiting";

const collectedPokemons = JSON.parse(localStorage.getItem("collection")) ?? [];

const pokemonArray = Array.from({ length: 1025 }, (_, i) => i + 1);

const pokemonPool = pokemonArray.filter(
  (value) => !collectedPokemons.includes(value),
);

let currentPokemon = null;
let attemptsRemaining = 2;

const alternativeButtons = document.querySelectorAll(
  "#alternatives-container button",
);
console.log(alternativeButtons);
function generateAlternatives() {
  const alternatives = [currentPokemon];

  while (alternatives.length < 6) {
    const randomIndex = Math.floor(Math.random() * pokemonSpecies.length);
    const randomPokemon = pokemonSpecies[randomIndex];

    if (!alternatives.some((value) => value.id === randomPokemon.id)) {
      alternatives.push(randomPokemon);
    }
  }

  return shuffleArray(alternatives);
}
function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [array[i], array[j]] = [array[j], array[i]];
  }

  return array;
}
alternativeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    handleGuess(button);
  });
});

function renderAlternatives() {
  const alternatives = generateAlternatives();
  alternativeButtons.forEach((button, index) => {
    button.dataset.id = alternatives[index].id;
    button.innerText = capitalizeFirstLetter(alternatives[index].name);
    button.classList.remove("incorrect", "shake");
    button.disabled = true;
  });
}
let guessesLeft = 2;
function handleGuess(button) {
  console.log("B");
  if (gameState !== "playing") return;
  console.log("A");
  if (Number(button.dataset.id) === currentPokemon.id) {
    collectedPokemons.push(currentPokemon.id);
    const index = pokemonPool.indexOf(currentPokemon.id);
    playCaptureAnimation(currentPokemon);
    if (index !== -1) {
      pokemonPool.splice(index, 1);
    }
    saveToLocalStorage();
    updateCollection();
    gameState = "captured";
  } else {
    button.disabled = true;
    button.classList.add("shake");
    button.classList.add("incorrect", "shake");
    guessesLeft--;
  }
  if (guessesLeft === 0) {
    giveUp();
  }
}
console.log(alternativeButtons.length);
function getNewestSprite(pokemon, direction) {
  for (let generation of generationOrder) {
    for (const [gameName, gameSprites] of Object.entries(
      pokemon.sprites.versions[generation],
    )) {
      if (gameName !== "icons" && gameSprites[direction]) {
        return gameSprites[direction];
      }
    }
  }
  return pokemon.sprites.front_default;
}

openCollection.addEventListener("click", () => {
  collectionModal.showModal();
});
closeCollectionButton.addEventListener("click", () => {
  collectionModal.close();
});

async function fetchFromUrl(url) {
  const response = await fetch(url);
  const data = await response.json();
  return data;
}
let collectionFilter = "all";
searchBar.addEventListener("input", () => {
  updateCollection();
});
const filterButtons = document.querySelectorAll(".filter-button");
// collectionFilter = filterButtons.dataset.filter;
for (const button of filterButtons) {
  button.addEventListener("click", () => {
    filterButtons.forEach((button) => {
      button.classList.remove("active");
    });
    button.classList.add("active");
    collectionFilter = button.dataset.filter;
    updateCollection();
  });
}
captureDialog.addEventListener("close", () => {
  prepareRound();
  // Prepare the next Pokémon
  // Reset the guessing interface
  // Hide the silhouette
  // Show the Pokéball
});
async function initializeGame() {
  pokemonSpecies = await fetchPokemonSpecies();
  prepareRound();
}

initializeGame();
async function fetchPokemonSpecies() {
  const pokemonListResponse = await fetchFromUrl(
    "https://pokeapi.co/api/v2/pokemon-species?limit=1025",
  );
  const pokemonList = pokemonListResponse.results.map((pokemon) => {
    const url = pokemon.url;
    const id = Number(url.split("/").at(-2));
    const name = pokemon.name;
    return { id, name };
  });
  return pokemonList;
}
function updateCollection() {
  collectionProgressBar.value = collectedPokemons.length;
  collectionCount.innerText = `${collectedPokemons.length} of ${pokemonArray.length} Pokémon collected`;
  collectionRemaining.innerText = `${pokemonPool.length} remaining`;
  collectionPercentage.innerText =
    ((collectedPokemons.length / pokemonArray.length) * 100).toFixed(2) + "%";

  const pokemonCollectionContainer = document.getElementById(
    "pokemon-collection-container",
  );
  pokemonCollectionContainer.innerHTML = "";

  const searchValue = searchBar.value.trim().toLowerCase();

  const pokemonList = pokemonSpecies
    .filter((element) => {
      if (collectionFilter === "collected") {
        return collectedPokemons.includes(element.id);
      } else if (collectionFilter === "missing") {
        return !collectedPokemons.includes(element.id);
      }
      return true;
    })
    .filter((element) => {
      if (
        (collectedPokemons.includes(element.id) &&
          element.name.includes(searchValue)) ||
        String(element.id).padStart(4, "0").includes(searchValue)
      ) {
        return element;
      }
    });

  for (const { id, name } of pokemonList) {
    const pokemon = document.createElement("button");
    const pokemonId = document.createElement("p");
    const pokemonName = document.createElement("p");
    const isCollected = collectedPokemons.includes(id);
    pokemonId.innerText = "#" + String(id).padStart(4, "0");
    pokemonName.innerText = collectedPokemons.includes(id)
      ? capitalizeFirstLetter(name)
      : "?????";

    pokemon.classList.add("collection-card");
    pokemonId.classList.add("pokemon-id");
    pokemonName.classList.add("pokemon-name");
    if (isCollected) {
      pokemon.classList.add("collected");
      pokemon.addEventListener("click", () => {
        showPokemonDetails(id);
      });
    } else {
      pokemon.classList.add("uncollected");
    }
    pokemon.append(pokemonId);
    pokemon.append(pokemonName);
    pokemonCollectionContainer.append(pokemon);
  }
}

async function showPokemonDetails(id) {
  const pokemonContainer = document.createElement("div");
  pokemonDetailsContainer.innerHTML = "";
  const pokemonData = await fetchFromUrl(url + "/pokemon/" + id);
  const identificationContainer = document.createElement("div");
  const infoContainer = document.createElement("div");
  const statsContainer = document.createElement("div");
  const abilityContainer = document.createElement("div");

  const pokeNumber = document.createElement("p");
  pokeNumber.innerText = "#" + String(pokemonData.id).padStart(4, "0");
  identificationContainer.append(pokeNumber);

  const pokemonName = document.createElement("p");
  pokemonName.innerText = capitalizeFirstLetter(pokemonData.species.name);
  identificationContainer.append(pokemonName);
  identificationContainer.classList.add("id-container");
  pokemonContainer.append(identificationContainer);

  const typeContainer = document.createElement("div");
  for (let types of pokemonData.types) {
    const typeIcon = document.createElement("img");

    typeIcon.src = await getPokemonTypeIcon(types.type.url);
    typeContainer.append(typeIcon);
  }

  for (let statType of pokemonData.stats) {
    const stats = document.createElement("p");
    stats.innerText = statType.stat.name + ": " + statType.base_stat;
    statsContainer.append(stats);
  }
  for (let specialAbilities of pokemonData.abilities) {
    const ability = document.createElement("p");
    ability.innerText = capitalizeFirstLetter(specialAbilities.ability.name);
    abilityContainer.append(ability);
  }
  const image = document.createElement("img");
  image.src = getNewestSprite(pokemonData, "front_default");
  infoContainer.classList.add("info-container");
  abilityContainer.classList.add("ability-container");
  infoContainer.append(statsContainer);
  infoContainer.append(abilityContainer);
  pokemonContainer.classList.add("inspect-card");
  typeContainer.classList.add("type-container");
  statsContainer.classList.add("stats-container");
  image.classList.add("inspect-sprite");
  pokemonContainer.append(typeContainer);
  pokemonContainer.append(image);
  pokemonContainer.append(infoContainer);
  pokemonDetailsContainer.append(pokemonContainer);
  inspectModal.showModal();
}

// DOM Init
const guessContainer = document.querySelector(".guess-container");

const pokemonMask = document.getElementById("pokemon-mask");
const nextPokeball = document.getElementById("next-pokeball");

nextPokeball.addEventListener("click", () => {
  openPokeball();
});
function openPokeball() {
  if (gameState !== "waiting") return;
  gameState = "opening";
  nextPokeball.classList.add("opening");
  guessContainer.classList.add("flash");
}
nextPokeball.addEventListener("animationend", (event) => {
  if (event.animationName === "pokeball-open") {
    console.log(gameState);
    startRound();
    console.log(gameState);
  }
});

async function prepareRound() {
  gameState = "loading";
  guessesLeft = 2;
  escapeImage.hidden = true;
  escapeImage.classList.remove("escaping");
  guessContainer.classList.remove("escaping");
  nextPokeball.classList.remove("opening");
  guessContainer?.classList.remove("flash");

  //OLD HARDMODE
  // guessInput.addEventListener("input", () => {
  //   errorStr.classList.add("invisible");
  // });
  // errorStr.classList.add("invisible");
  // hintStr.classList.add("invisible");
  // hintStr.innerText = "";
  // hintButton.innerText = "Hint (0/2)";
  // hintCounter = 0;
  // hint = [];
  // guessInput.value = "";
  // guessButton.disabled = true;
  // hintButton.disabled = true;

  currentPokemon = await getRandomPokemon();
  renderAlternatives();

  pokemonMask.hidden = true;
  const image = new Image();
  image.src = currentPokemon.sprite;
  await image.decode();

  escapeImage.src = currentPokemon.backSprite;
  await escapeImage.decode();
  pokemonMask.style.setProperty(
    "--pokemon-sprite",
    `url("${currentPokemon.sprite}")`,
  );
  nextPokeball.hidden = false;
  gameState = "waiting";
  updateCollection();
}

function startRound() {
  nextPokeball.hidden = true;
  pokemonMask.hidden = false;
  alternativeButtons.forEach((button) => {
    button.disabled = false;
  });
  gameState = "playing";
}

function normalizeName(input) {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function checkInput(input, answer) {
  const normalizedInput = normalizeName(input);
  const normalizedAnswer = normalizeName(answer);

  if (normalizedAnswer === "nidoranf" || normalizedAnswer === "nidoranm") {
    if (["nidoran", "nidoranf", "nidoranm"].includes(normalizedInput)) {
      return true;
    }
  }
  return normalizedInput === normalizedAnswer;
}

let hintCounter = 0;

function revealHint(currentHint, answer) {
  if (currentHint.length === 0) {
    for (let i = 0; i < answer.length; i++) {
      if (i === 0) {
        hint[i] = answer[i].toUpperCase();
      } else {
        hint[i] = "*";
      }
    }
    hintButton.innerText = "Hint (1/2)";
  } else {
    hint[hint.length - 1] = answer.at(-1);
  }
  hintCounter += 1;
  if (hintCounter === 2) {
    hintButton.innerText = "Give up!";
  }
  if (hintCounter === 3) {
    giveUp();
  }

  return hint.join("");
}

async function getPokemonTypeIcon(typeUrl) {
  const type = await fetchFromUrl(typeUrl);
  return type.sprites["generation-ix"]["scarlet-violet"].name_icon;
}

function capitalizeFirstLetter(string) {
  return string.replace(/^./, string[0].toUpperCase());
}

function saveToLocalStorage() {
  localStorage.setItem("collection", JSON.stringify(collectedPokemons));
}

async function getRandomPokemon() {
  const randomId = pokemonPool[Math.floor(Math.random() * pokemonPool.length)];
  const pokemon = await fetchFromUrl(url + "/pokemon/" + randomId);
  const pokemonObject = {
    id: randomId,
    name: pokemon.species.name,
    sprite: getNewestSprite(pokemon, "front_default"),
    backSprite: getNewestSprite(pokemon, "back_default"),
  };
  return pokemonObject;
}

function playCaptureAnimation(pokemon) {
  captureImage.src = pokemon.sprite;
  captureImage.alt = pokemon.name;
  captureDialog.showModal();
}

function giveUp() {
  gameState = "escaping";
  pokemonMask.hidden = true;
  escapeImage.src = currentPokemon.backSprite;
  escapeImage.hidden = false;
  escapeImage.classList.add("escaping");
  guessContainer.classList.add("escaping");
  // OLD HARDMODE
  // guessButton.disabled = true;
  // hintButton.disabled = true;
}
escapeImage.addEventListener("animationend", (event) => {
  if (event.animationName === "pokemon-escape") {
    prepareRound();
  }
});

// const guessButton = document.getElementById("guess-button");
// const guessInput = document.getElementById("guess-input");
// const hintButton = document.getElementById("hint-button");
// guessButton.addEventListener("click", () => handleGuess());
// function handleGuess() {
//   const result = checkInput(guessInput.value, currentPokemon.name);
//   if (result) {
//     collectedPokemons.push(currentPokemon.id);
//     const index = pokemonPool.indexOf(currentPokemon.id);
//     playCaptureAnimation(currentPokemon);
//     if (index !== -1) {
//       pokemonPool.splice(index, 1);
//     }
//     saveToLocalStorage();
//     updateCollection();
//     guessButton.disabled = true;
//     gameState = "captured";
//   } else {
//     errorStr.classList.remove("invisible");
//     hintButton.disabled = false;
//     guessButton.classList.add("shake");
//   }
// }
// guessButton.addEventListener("animationend", (event) => {
//   if (event.animationName === "wrong-guess") {
//     guessButton.classList.remove("shake");
//   }
// });
// hintButton.addEventListener("click", () => {
//   hintStr.classList.remove("invisible");
//   hintStr.innerText = revealHint(hintStr.innerText, currentPokemon.name);
// });
