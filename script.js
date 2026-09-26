const modeButtons = document.querySelectorAll('.mode-button');
const keyInput = document.getElementById('keyInput');
const sourceInput = document.getElementById('sourceInput');
const resultOutput = document.getElementById('resultOutput');
const sourceLabel = document.getElementById('sourceLabel');
const resultLabel = document.getElementById('resultLabel');
const wheelSvg = document.getElementById('wheelSvg');
const wheelShift = document.getElementById('wheelShift');
const expandBtn = document.getElementById('expandBtn');
const modal = document.getElementById('modal');
const modalText = document.getElementById('modalText');
const modalClose = document.querySelector('.modal-close');
let elementFocusedBeforeModal = null;

const alphabet = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', '␣'];
let mode = 'encrypt';

function normalizeText(value) {
  const cleaned = value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toUpperCase()
    .replace(/[^A-Z ]+/g, '');
  return cleaned;
}

function getShiftedText(text, shift) {
  const normalized = normalizeText(text);
  const offset = ((shift % alphabet.length) + alphabet.length) % alphabet.length;

  return Array.from(normalized, (char) => {
    const index = alphabet.indexOf(char === ' ' ? '␣' : char);
    if (index === -1) {
      return '';
    }
    return alphabet[shiftIndex(index, offset)];
  }).join('').replace(/␣/g, ' ');
}

function updateLabels() {
  if (mode === 'encrypt') {
    sourceLabel.textContent = 'Message';
    resultLabel.textContent = 'Message chiffré';
    sourceInput.placeholder = 'Entrez un message';
    resultOutput.placeholder = 'Résultat du chiffrement';
  } else {
    sourceLabel.textContent = 'Message chiffré';
    resultLabel.textContent = 'Message';
    sourceInput.placeholder = 'Entrez un message chiffré';
    resultOutput.placeholder = 'Résultat du déchiffrement';
  }
}

function shiftIndex(index, shift) {
  const offset = ((shift % alphabet.length) + alphabet.length) % alphabet.length;
  return (index + offset) % alphabet.length;
}

function polarPoint(angle, radius) {
  const rad = (angle * Math.PI) / 180;
  return {
    x: 210 + Math.cos(rad) * radius,
    y: 210 + Math.sin(rad) * radius,
  };
}

function ringSegmentPath(innerRadius, outerRadius, startAngle, endAngle) {
  const startOuter = polarPoint(startAngle, outerRadius);
  const endOuter = polarPoint(endAngle, outerRadius);
  const startInner = polarPoint(endAngle, innerRadius);
  const endInner = polarPoint(startAngle, innerRadius);

  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  return `M ${startOuter.x} ${startOuter.y} A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${endOuter.x} ${endOuter.y} L ${startInner.x} ${startInner.y} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${endInner.x} ${endInner.y} Z`;
}

function renderWheel(shift) {
  wheelSvg.innerHTML = '';
  const segmentAngle = 360 / alphabet.length;

  alphabet.forEach((letter, index) => {
    const startAngle = -90 + index * segmentAngle;
    const endAngle = startAngle + segmentAngle;

    const outerPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    outerPath.setAttribute('d', ringSegmentPath(135, 190, startAngle, endAngle));
    outerPath.setAttribute('fill', index % 2 === 0 ? '#2f55c9' : '#3356df');
    outerPath.setAttribute('class', 'wheel-segment');
    wheelSvg.appendChild(outerPath);

    const outerMid = startAngle + segmentAngle / 2;
    const outerTextPos = polarPoint(outerMid, 162);
    const outerText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    outerText.setAttribute('x', outerTextPos.x.toString());
    outerText.setAttribute('y', outerTextPos.y.toString());
    outerText.setAttribute('class', 'wheel-label outer');
    outerText.textContent = letter === '␣' ? '␣' : letter;
    wheelSvg.appendChild(outerText);

    const innerLetter = alphabet[shiftIndex(index, shift)];
    const innerPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    innerPath.setAttribute('d', ringSegmentPath(70, 130, startAngle, endAngle));
    innerPath.setAttribute('fill', index % 2 === 0 ? '#54606f' : '#4a5766');
    innerPath.setAttribute('class', 'wheel-segment');
    wheelSvg.appendChild(innerPath);

    const innerTextPos = polarPoint(outerMid, 108);
    const innerText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    innerText.setAttribute('x', innerTextPos.x.toString());
    innerText.setAttribute('y', innerTextPos.y.toString());
    innerText.setAttribute('class', 'wheel-label inner');
    innerText.textContent = innerLetter === '␣' ? '␣' : innerLetter;
    wheelSvg.appendChild(innerText);
  });
}

function updateResult() {
  const rawText = sourceInput.value;
  const cleanText = normalizeText(rawText);

  if (rawText !== cleanText) {
    sourceInput.value = cleanText;
  }

  const parsedKey = Number(keyInput.value);
  const key = Number.isFinite(parsedKey) ? Math.trunc(parsedKey) : 0;

  if (keyInput.value !== '' && parsedKey !== key) {
    keyInput.value = String(key);
  }

  const shift = mode === 'encrypt' ? key : -key;
  resultOutput.value = getShiftedText(cleanText, shift);
  wheelShift.textContent = `Décalage : ${key}`;
  renderWheel(key);
}

modeButtons.forEach((button) => {
  button.addEventListener('click', () => {
    if (button.dataset.mode === mode) {
      return;
    }

    modeButtons.forEach((btn) => {
      btn.classList.remove('active');
      btn.setAttribute('aria-pressed', 'false');
    });

    button.classList.add('active');
    button.setAttribute('aria-pressed', 'true');

    const previousSource = sourceInput.value;
    const previousResult = resultOutput.value;
    sourceInput.value = previousResult;
    resultOutput.value = previousSource;

    mode = button.dataset.mode;
    updateLabels();
    updateResult();
  });
});

keyInput.addEventListener('input', updateResult);
sourceInput.addEventListener('input', updateResult);

expandBtn.addEventListener('click', () => {
  elementFocusedBeforeModal = document.activeElement;
  modalText.textContent = resultOutput.value;
  modal.removeAttribute('hidden');
  expandBtn.setAttribute('aria-expanded', 'true');
  modalClose.focus();
});

function closeResultModal() {
  modal.setAttribute('hidden', '');
  expandBtn.setAttribute('aria-expanded', 'false');
  elementFocusedBeforeModal?.focus();
  elementFocusedBeforeModal = null;
}

modalClose.addEventListener('click', closeResultModal);

modal.addEventListener('click', (event) => {
  if (event.target === modal) {
    closeResultModal();
  }
});

document.addEventListener('keydown', (event) => {
  if (modal.hasAttribute('hidden')) {
    return;
  }

  if (event.key === 'Escape') {
    closeResultModal();
  } else if (event.key === 'Tab') {
    event.preventDefault();
    modalClose.focus();
  }
});

updateLabels();
updateResult();
