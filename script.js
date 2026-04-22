// --- State Variables ---
let network = null;
let nodesData = new vis.DataSet();
let edgesData = new vis.DataSet();
let adjacencyList = new Map();
let isTraversing = false;
let isPaused = false;
let shouldStepNext = false;

// --- Color & UI Constants ---
const COLORS = {
    UNVISITED: { background: '#0ea5e9', border: '#ffffff' },
    VISITING: { background: '#f59e0b', border: '#ffffff' },
    VISITED: { background: '#10b981', border: '#ffffff' }
};
const PLACEHOLDERS = {
    activity: "Activity1 1 4\nActivity2 3 5\nActivity3 0 6\nActivity4 5 7\nActivity5 3 9\nActivity6 5 9\nActivity7 6 10\nActivity8 8 11\nActivity9 8 12\nActivity10 2 14\nActivity11 12 16",
    job: "Job1 4 20\nJob2 1 10\nJob3 1 40\nJob4 1 30",
    knapsack: "Item1 60 10\nItem2 100 20\nItem3 120 30",
    huffman: "BEEP BEEP BARP BARP",
    hill: "1 2 3\n4 0 6\n7 5 8", // Simpler 8-puzzle
    genetic: "2.4 0.7 8 -2 5 1.1\n-0.4 2.7 5 -1 7 0.1\n-1 2 2 -3 2 0.9\n4 7 12 6.1 1.4 -4\n3.1 4 0 2.4 4.8 0\n-2 3 -7 6 3 3"
};

const HINTS = {
    activity: "Format: [Name] [Start] [End]. One per line.",
    job: "Format: [ID] [Deadline] [Profit]. One per line.",
    knapsack: "Format: [Name] [Value] [Weight]. One per line.",
    huffman: "Enter a message or [Char] [Freq].",
    hill: "Enter 3x3 grid (0 for empty).",
    genetic: "Enter rows of 6 weights (Generation 0)."
};

// --- DOM Elements ---
const elCanvasContainer = document.querySelector('.canvas-container');
const elTabs = {
    graph: document.getElementById('tabGraph'),
    greedy: document.getElementById('tabGreedy'),
    heuristic: document.getElementById('tabHeuristic')
};
const elSections = {
    graph: document.getElementById('sectionGraph'),
    greedy: document.getElementById('sectionGreedy'),
    heuristic: document.getElementById('sectionHeuristic')
};
// ... other elements ...
const elEdgeList = document.getElementById('edgeList');
const elStartNode = document.getElementById('startNode');
const elBtnBuild = document.getElementById('btnBuild');
const elBtnBFS = document.getElementById('btnBFS');
const elBtnDFS = document.getElementById('btnDFS');
const elBtnReset = document.getElementById('btnReset');
const elSpeedSlider = document.getElementById('speedSlider');
const statusMessage = document.getElementById('statusMessage');
const elStepLog = document.getElementById('stepLog');
const elBtnPause = document.getElementById('btnPause');
const elBtnNext = document.getElementById('btnNext');

const elGreedyType = document.getElementById('greedyType');
const elGreedyInput = document.getElementById('greedyInput');
const elGreedyHint = document.getElementById('greedyHint');
const elKnapsackCapacityGroup = document.getElementById('knapsackCapacityGroup');
const elKnapsackCapacity = document.getElementById('knapsackCapacity');
const elBtnRunGreedy = document.getElementById('btnRunGreedy');

const elHeuristicType = document.getElementById('heuristicType');
const elHeuristicInput = document.getElementById('heuristicInput');
const elHeuristicHint = document.getElementById('heuristicHint');
const elGAParams = document.getElementById('gaControls');
const elGAPopSize = document.getElementById('gaPopSize');
const elGAMutation = document.getElementById('gaMutation');
const elBtnRunHeuristic = document.getElementById('btnRunHeuristic');

const elCustomVisualArea = document.getElementById('customVisualArea');
const elNetworkArea = document.getElementById('mynetwork');

// --- Initialization ---
function init() {
    initNetwork();
    setupEventListeners();
    updateGreedyUI(); 
    updateHeuristicUI();
}

function initNetwork() {
    const data = { nodes: nodesData, edges: edgesData };
    const options = {
        nodes: {
            shape: 'circle',
            size: 25,
            font: { size: 16, color: '#ffffff', face: 'Inter' },
            borderWidth: 2,
            color: Object.assign({}, COLORS.UNVISITED)
        },
        edges: {
            width: 2,
            color: { color: 'rgba(255, 255, 255, 0.2)', highlight: '#ffffff' },
            smooth: { type: 'continuous' }
        },
        physics: {
            barnesHut: { gravitationalConstant: -2000, centralGravity: 0.1, springLength: 150, springConstant: 0.04 },
            stabilization: { iterations: 150 }
        }
    };
    network = new vis.Network(elNetworkArea, data, options);
}

// --- UI Logic ---

function setupEventListeners() {
    elTabs.graph.addEventListener('click', () => switchTab('graph'));
    elTabs.greedy.addEventListener('click', () => switchTab('greedy'));
    elTabs.heuristic.addEventListener('click', () => switchTab('heuristic'));
    
    elGreedyType.addEventListener('change', updateGreedyUI);
    elHeuristicType.addEventListener('change', updateHeuristicUI);
    
    elBtnBuild.addEventListener('click', buildGraph);
    elBtnReset.addEventListener('click', resetColors);
    elBtnBFS.addEventListener('click', () => runTraversal('BFS'));
    elBtnDFS.addEventListener('click', () => runTraversal('DFS'));
    elBtnRunGreedy.addEventListener('click', runGreedyAlgorithm);
    elBtnRunHeuristic.addEventListener('click', runHeuristicAlgorithm);
    elBtnPause.addEventListener('click', togglePause);
    elBtnNext.addEventListener('click', () => { if (isPaused) shouldStepNext = true; });
}

function switchTab(tab) {
    Object.keys(elTabs).forEach(k => {
        elTabs[k].classList.toggle('active', k === tab);
        elSections[k].classList.toggle('active', k === tab);
    });
    
    // Reset global state
    elCanvasContainer.classList.remove('split-mode');
    elNetworkArea.style.display = 'none';
    elCustomVisualArea.classList.remove('active');
    
    if (tab === 'graph') {
        elNetworkArea.style.display = 'block';
        network.setOptions({ layout: { hierarchical: { enabled: false } }, physics: { enabled: true } });
        showMessage('Switched to Graph Traversal', 'success');
    } else if (tab === 'greedy') {
        showMessage('Switched to Greedy Algorithms', 'success');
        updateGreedyUI();
    } else {
        showMessage('Switched to Heuristic & AI', 'success');
        updateHeuristicUI();
    }
}

function updateGreedyUI() {
    const type = elGreedyType.value;
    elGreedyInput.placeholder = PLACEHOLDERS[type];
    elGreedyHint.textContent = HINTS[type];
    elKnapsackCapacityGroup.style.display = (type === 'knapsack') ? 'flex' : 'none';
    elCustomVisualArea.innerHTML = '';
}

function updateHeuristicUI() {
    const type = elHeuristicType.value;
    elHeuristicInput.placeholder = PLACEHOLDERS[type];
    elHeuristicHint.textContent = HINTS[type];
    elGAParams.style.display = (type === 'genetic') ? 'flex' : 'none';
    elCustomVisualArea.innerHTML = '';
}

function addLog(msg, type = '') {
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    entry.textContent = msg;
    elStepLog.appendChild(entry);
    elStepLog.scrollTop = elStepLog.scrollHeight;
}

function clearLog() {
    elStepLog.innerHTML = '';
}

function showMessage(msg, type = 'error') {
    statusMessage.textContent = msg;
    statusMessage.className = `status-message show ${type}`;
    setTimeout(() => statusMessage.classList.remove('show'), 3000);
}

async function sleep(ms) {
    let start = Date.now();
    while (Date.now() - start < ms || isPaused) {
        if (isPaused) {
            if (shouldStepNext) {
                shouldStepNext = false;
                return; // Exit sleep early to perform one step
            }
            await new Promise(r => setTimeout(r, 100));
            start += 100;
        } else {
            await new Promise(r => setTimeout(r, 20));
        }
    }
}

function togglePause() {
    isPaused = !isPaused;
    if (isPaused) {
        elBtnPause.innerHTML = '<i class="fas fa-play"></i> Resume';
        elBtnPause.classList.add('is-paused');
        const badge = document.createElement('div');
        badge.id = 'pauseBadge';
        badge.className = 'paused-badge';
        badge.textContent = 'SYSTEM PAUSED';
        document.body.appendChild(badge);
    } else {
        elBtnPause.innerHTML = '<i class="fas fa-pause"></i> Pause';
        elBtnPause.classList.remove('is-paused');
        const badge = document.getElementById('pauseBadge');
        if (badge) badge.remove();
    }
}

function getDelay() {
    const val = parseInt(elSpeedSlider.value);
    return Math.max(50, 2050 - (val * 20));
}

// --- Graph Traversal Logic ---

function parseEdgeList(text) {
    const list = new Map();
    const lines = text.split('\n');
    for (let line of lines) {
        line = line.trim();
        if (!line) continue;
        const parts = line.split(/[\s,]+/).filter(Boolean);
        if (parts.length >= 2) {
            const u = parts[0], v = parts[1];
            if (!list.has(u)) list.set(u, []);
            if (!list.has(v)) list.set(v, []);
            if (!list.get(u).includes(v)) list.get(u).push(v);
            if (!list.get(v).includes(u)) list.get(v).push(u);
        }
    }
    return list;
}

function buildGraph() {
    if (isTraversing) return;
    const text = elEdgeList.value || elEdgeList.placeholder;
    const list = parseEdgeList(text);
    if (list.size === 0) return showMessage('Empty edge list!');
    
    adjacencyList = list;
    nodesData.clear();
    edgesData.clear();
    
    nodesData.add(Array.from(list.keys()).map(id => ({ id, label: id, color: Object.assign({}, COLORS.UNVISITED) })));
    const edges = [];
    const seen = new Set();
    for (const [u, neighbors] of list) {
        for (const v of neighbors) {
            if (!seen.has(`${v}-${u}`)) {
                edges.push({ from: u, to: v });
                seen.add(`${u}-${v}`);
            }
        }
    }
    edgesData.add(edges);
    if (!elStartNode.value && nodesData.length > 0) elStartNode.value = nodesData.getIds()[0];
    showMessage('Graph Built', 'success');
}

function resetColors() {
    nodesData.update(nodesData.getIds().map(id => ({ id, color: Object.assign({}, COLORS.UNVISITED) })));
}

async function runTraversal(type) {
    if (isTraversing) return;
    if (nodesData.length === 0) return showMessage('Build graph first!');
    
    const start = elStartNode.value || nodesData.getIds()[0];
    isTraversing = true;
    clearLog();
    resetColors();
    addLog(`Starting ${type} from node ${start}`, 'highlight');

    try {
        if (type === 'BFS') await bfs(start);
        else await dfs(start);
        showMessage(`${type} Completed`, 'success');
    } catch(e) { console.error(e); }
    
    isTraversing = false;
}

async function bfs(start) {
    const queue = [start], visited = new Set([start]);
    nodesData.update({ id: start, color: Object.assign({}, COLORS.VISITING) });
    while (queue.length > 0) {
        const curr = queue.shift();
        addLog(`Visiting node ${curr}`);
        nodesData.update({ id: curr, color: Object.assign({}, COLORS.VISITED) });
        await sleep(getDelay());
        for (const n of adjacencyList.get(curr) || []) {
            if (!visited.has(n)) {
                visited.add(n);
                queue.push(n);
                nodesData.update({ id: n, color: Object.assign({}, COLORS.VISITING) });
                await sleep(getDelay());
            }
        }
    }
}

async function dfs(start) {
    const stack = [start], visited = new Set();
    while (stack.length > 0) {
        const curr = stack.pop();
        if (!visited.has(curr)) {
            visited.add(curr);
            addLog(`Visiting node ${curr}`);
            nodesData.update({ id: curr, color: Object.assign({}, COLORS.VISITING) });
            await sleep(getDelay());
            nodesData.update({ id: curr, color: Object.assign({}, COLORS.VISITED) });
            const neighbors = adjacencyList.get(curr) || [];
            for (let i = neighbors.length-1; i>=0; i--) {
                if (!visited.has(neighbors[i])) stack.push(neighbors[i]);
            }
        }
    }
}

// --- Greedy Algorithms Logic ---

async function runGreedyAlgorithm() {
    if (isTraversing) return;
    const type = elGreedyType.value;
    const input = elGreedyInput.value || PLACEHOLDERS[type];
    
    isTraversing = true;
    clearLog();
    elCustomVisualArea.innerHTML = '';
    
    // Toggle visualization areas and layout modes
    if (type === 'huffman') {
        elCanvasContainer.classList.add('split-mode');
        elNetworkArea.style.display = 'block';
        elCustomVisualArea.classList.add('active');
        
        // Switch to Hierarchical Layout
        network.setOptions({
            layout: {
                hierarchical: {
                    enabled: true,
                    direction: 'UD',
                    sortMethod: 'directed',
                    levelSeparation: 120,
                    nodeSpacing: 150,
                    parentCentralization: true
                }
            },
            physics: { enabled: false }
        });
    } else {
        elCanvasContainer.classList.remove('split-mode');
        elNetworkArea.style.display = 'none';
        elCustomVisualArea.classList.add('active');
        
        // Reset to Standard
        network.setOptions({
            layout: { hierarchical: { enabled: false } },
            physics: { enabled: true }
        });
    }

    try {
        switch(type) {
            case 'activity': await solveActivitySelection(input); break;
            case 'job': await solveJobSequencing(input); break;
            case 'knapsack': await solveKnapsack(input); break;
            case 'huffman': await solveHuffman(input); break;
        }
        showMessage('Algorithm Finished', 'success');
    } catch(e) {
        console.error(e);
        showMessage('Check input format!');
    }
    
    isTraversing = false;
}

async function solveActivitySelection(text) {
    const lines = text.trim().split('\n');
    const activities = lines.map(l => {
        const [name, s, e] = l.split(/\s+/);
        return { name, start: parseInt(s), end: parseInt(e) };
    }).sort((a,b) => a.end - b.end);

    addLog('Step 1: Sort activities by end time', 'highlight');
    renderTimeline(activities);
    await sleep(getDelay());

    let lastEnd = -1;
    const selected = [];

    for (let act of activities) {
        const bar = document.getElementById(`bar-${act.name}`);
        addLog(`Checking ${act.name} (Start: ${act.start}, End: ${act.end})`);
        bar.parentElement.parentElement.classList.add('processing');
        await sleep(getDelay());

        if (act.start >= lastEnd) {
            selected.push(act);
            lastEnd = act.end;
            bar.classList.add('selected');
            addLog(`Selected ${act.name}! Next available slot after ${lastEnd}`, 'success');
        } else {
            bar.classList.add('rejected');
            addLog(`Rejected ${act.name} (overlaps with previous activity)`);
        }
        await sleep(getDelay());
    }
}

async function solveJobSequencing(text) {
    const lines = text.trim().split('\n');
    const jobs = lines.map(l => {
        const [id, d, p] = l.split(/\s+/);
        return { id, deadline: parseInt(d), profit: parseInt(p) };
    }).sort((a,b) => b.profit - a.profit);

    const maxD = Math.max(...jobs.map(j => j.deadline));
    const result = new Array(maxD).fill(null);
    
    addLog(`Step 1: Sort jobs by profit (Descending)`, 'highlight');
    renderJobSlots(maxD, jobs);
    await sleep(getDelay());

    for (let job of jobs) {
        addLog(`Analyzing Job ${job.id} (Profit: ${job.profit}, Deadline: ${job.deadline})`);
        await sleep(getDelay());
        
        for (let j = Math.min(maxD, job.deadline) - 1; j >= 0; j--) {
            if (result[j] === null) {
                result[j] = job;
                const slot = document.getElementById(`slot-${j}`);
                slot.textContent = job.id;
                slot.classList.add('selected');
                addLog(`Scheduled Job ${job.id} at slot ${j+1}`, 'success');
                break;
            }
        }
        await sleep(getDelay());
    }
}

async function solveKnapsack(text) {
    const capacity = parseInt(elKnapsackCapacity.value);
    const lines = text.trim().split('\n');
    const items = lines.map(l => {
        const [name, v, w] = l.split(/\s+/);
        return { name, value: parseInt(v), weight: parseInt(w), ratio: parseInt(v)/parseInt(w) };
    }).sort((a,b) => b.ratio - a.ratio);

    addLog(`Capacity: ${capacity}. Sorting by Value/Weight Ratio.`, 'highlight');
    renderKnapsackUI(items, capacity);
    await sleep(getDelay());

    let currentWeight = 0;
    let totalValue = 0;

    for (let item of items) {
        const card = document.getElementById(`card-${item.name}`);
        card.classList.add('processing');
        addLog(`Processing ${item.name} (W:${item.weight}, V:${item.value})`);
        await sleep(getDelay());

        if (currentWeight + item.weight <= capacity) {
            currentWeight += item.weight;
            totalValue += item.value;
            fillKnapsack(item.name, 100, item.value);
            card.classList.add('taken');
            addLog(`Took 100% of ${item.name}.`, 'success');
        } else {
            const remain = capacity - currentWeight;
            const fraction = remain / item.weight;
            totalValue += item.value * fraction;
            fillKnapsack(item.name, fraction * 100, item.value * fraction);
            currentWeight = capacity;
            card.classList.add('taken');
            addLog(`Took ${(fraction*100).toFixed(1)}% of ${item.name} to fill bag.`, 'success');
            break;
        }
        await sleep(getDelay());
    }
    addLog(`Final Total Value: ${totalValue.toFixed(2)}`, 'highlight');
}

async function solveHuffman(input) {
    let freqMap = [];
    
    // Check if input is a raw message or freq list
    if (input.includes('\n') || input.split(/\s+/).length > 2) {
        // Likely freq list or long message. If it looks like [Char Freq], parse as such.
        const lines = input.trim().split('\n');
        if (lines[0].split(/\s+/).length >= 2) {
            addLog("Parsing input as [Character Frequency] list...");
            freqMap = lines.map(l => {
                const parts = l.trim().split(/\s+/);
                return { char: parts[0], freq: parseInt(parts[1]) };
            });
        } else {
            addLog("Parsing input as raw message...");
            const counts = {};
            for (let char of input) counts[char] = (counts[char] || 0) + 1;
            freqMap = Object.entries(counts).map(([char, freq]) => ({ char, freq }));
        }
    } else {
        // Single word or short message
        addLog("Parsing input as raw message...");
        const counts = {};
        for (let char of input) counts[char] = (counts[char] || 0) + 1;
        freqMap = Object.entries(counts).map(([char, freq]) => ({ char, freq }));
    }

    addLog(`Step 1: Analyzing the message to create a frequency table...`, 'highlight');
    renderHuffmanTable(freqMap, "Character Frequency Table");
    await sleep(getDelay());

    addLog(`Note: In Huffman coding, less frequent characters get longer binary codes.`, 'success');

    // Build internal tree nodes
    let nodes = freqMap.map(d => ({ 
        label: `${d.char === ' ' ? 'Space' : d.char}:${d.freq}`, 
        freq: d.freq, 
        left: null, 
        right: null, 
        char: d.char 
    }));
    
    addLog(`Step 2: Building the Tree. I will repeatedly pick the TWO smallest frequencies...`, 'highlight');
    
    while (nodes.length > 1) {
        nodes.sort((a,b) => a.freq - b.freq);
        const left = nodes.shift();
        const right = nodes.shift();
        
        const newNode = {
            label: `Sum:${left.freq + right.freq}`,
            freq: left.freq + right.freq,
            left: left,
            right: right
        };
        nodes.push(newNode);
        addLog(`Greedy Step: Combine '${left.label}' and '${right.label}' → Parent node: ${newNode.freq}`);
        await sleep(getDelay());
    }

    const root = nodes[0];
    addLog(`Step 3: Tree building complete! Extracting binary paths...`, 'highlight');

    // Extract codes
    const codes = {};
    function getCodes(node, path = "") {
        if (node.char) {
            codes[node.char] = path;
            return;
        }
        if (node.left) getCodes(node.left, path + "0");
        if (node.right) getCodes(node.right, path + "1");
    }
    getCodes(root);

    // Final visualization
    renderHuffmanTable(freqMap, "Final Compressed Codes", codes);
    addLog(`Success: All characters mapped to optimal binary strings.`, 'success');
    
    nodesData.clear();
    edgesData.clear();
    
    function traverse(node, id = "root", level = 0) {
        nodesData.add({ 
            id, 
            label: node.label, 
            level, // Crucial for hierarchical layout
            shape: node.char ? 'box' : 'circle', 
            color: node.char ? COLORS.VISITED : COLORS.UNVISITED,
            font: { size: 14 }
        });
        if (node.left) {
            const lid = id + '0';
            edgesData.add({ from: id, to: lid, label: '0', font: { align: 'top', color: '#facc15' } });
            traverse(node.left, lid, level + 1);
        }
        if (node.right) {
            const rid = id + '1';
            edgesData.add({ from: id, to: rid, label: '1', font: { align: 'top', color: '#facc15' } });
            traverse(node.right, rid, level + 1);
        }
    }
    traverse(root);
    setTimeout(() => network.fit(), 200);

    // --- NEW: Encoding & Decoding Phases ---
    let originalMessage = "";
    if (!input.includes('\n') && input.trim().length > 0) {
        originalMessage = input.trim();
    } else {
        // Fallback for freq list: Use first 5 unique characters if available
        originalMessage = freqMap.slice(0, 5).map(f => f.char).join('');
    }

    await sleep(1000);
    renderHuffmanConsole();
    
    // Step 4: Encoding
    const binaryString = await showEncodingProcess(originalMessage, codes);
    
    // Step 5: Decoding
    await showDecodingProcess(binaryString, root);
}

function renderHuffmanConsole() {
    const console = document.createElement('div');
    console.className = 'huffman-console';
    console.innerHTML = `
        <div class="console-row">
            <div class="console-label">Original Message</div>
            <div id="originStream" class="stream-viz"></div>
        </div>
        <div class="console-row">
            <div class="console-label">Encoded (Binary)</div>
            <div id="binaryStream" class="stream-viz"></div>
        </div>
        <div class="console-row">
            <div class="console-label">Decoded Result</div>
            <div id="decodeStream" class="stream-viz"></div>
        </div>
        <div id="compressionStats" class="encoding-summary"></div>
    `;
    elCustomVisualArea.appendChild(console);
}

async function showEncodingProcess(msg, codes) {
    addLog(`Phase 4: Visual Encoding starting...`, 'highlight');
    const originStream = document.getElementById('originStream');
    const binaryStream = document.getElementById('binaryStream');
    let fullBinary = "";

    for (let char of msg) {
        const charBox = document.createElement('div');
        charBox.className = 'bit-box active';
        charBox.textContent = char === ' ' ? '_' : char;
        originStream.appendChild(charBox);
        
        const code = codes[char];
        addLog(`Encoding '${char}' → ${code}`);
        
        // Animate bits appearing
        for (let bit of code) {
            const bitBox = document.createElement('div');
            bitBox.className = 'bit-box active';
            bitBox.textContent = bit;
            binaryStream.appendChild(bitBox);
            fullBinary += bit;
            await sleep(getDelay() / 3);
            bitBox.classList.remove('active');
        }
        
        await sleep(getDelay() / 2);
        charBox.classList.remove('active');
        charBox.classList.add('processed');
    }
    return fullBinary;
}

async function showDecodingProcess(binStr, root) {
    addLog(`Phase 5: Visual Decoding (Tree Traversal)...`, 'highlight');
    const binaryStream = document.getElementById('binaryStream');
    const decodeStream = document.getElementById('decodeStream');
    const bitBoxes = binaryStream.querySelectorAll('.bit-box');
    
    let currentNode = root;
    let currentPath = "root";
    
    // Initial highlight
    nodesData.update({ id: currentPath, color: COLORS.VISITING });

    for (let i = 0; i < binStr.length; i++) {
        const bit = binStr[i];
        const bitBox = bitBoxes[i];
        
        bitBox.classList.add('active');
        addLog(`Bit ${bit}: Moving ${bit === '0' ? 'Left' : 'Right'}`);
        
        // Reset previous node color if not root
        nodesData.update({ id: currentPath, color: currentNode.char ? COLORS.VISITED : COLORS.UNVISITED });
        
        if (bit === '0') {
            currentNode = currentNode.left;
            currentPath += '0';
        } else {
            currentNode = currentNode.right;
            currentPath += '1';
        }
        
        // Highlight new current node
        nodesData.update({ id: currentPath, color: COLORS.VISITING });
        await sleep(getDelay());
        
        bitBox.classList.remove('active');
        bitBox.classList.add('processed');

        if (currentNode.char) {
            addLog(`Reached Leaf! Decoded char: '${currentNode.char}'`, 'success');
            const resBox = document.createElement('div');
            resBox.className = 'char-box';
            resBox.textContent = currentNode.char === ' ' ? '[SP]' : currentNode.char;
            decodeStream.appendChild(resBox);
            
            // Pulsate leaf
            nodesData.update({ id: currentPath, color: { background: '#facc15', border: '#ffffff' } });
            await sleep(getDelay());
            
            // Reset to Root
            nodesData.update({ id: currentPath, color: COLORS.VISITED });
            currentNode = root;
            currentPath = "root";
            nodesData.update({ id: currentPath, color: COLORS.VISITING });
            await sleep(getDelay() / 2);
        }
    }
    // Cleanup final highlight
    nodesData.update({ id: "root", color: COLORS.UNVISITED });
}

function renderHuffmanTable(data, title, codes = null) {
    elCustomVisualArea.innerHTML = `<h3>${title}</h3>`;
    elCustomVisualArea.classList.add('active');
    
    const table = document.createElement('table');
    table.className = 'huffman-table';
    table.innerHTML = `
        <thead>
            <tr>
                <th>Character</th>
                <th>Frequency</th>
                ${codes ? '<th>Binary Code</th>' : ''}
            </tr>
        </thead>
        <tbody>
            ${data.map(d => `
                <tr>
                    <td>${d.char === ' ' ? '[Space]' : d.char}</td>
                    <td>${d.freq}</td>
                    ${codes ? `<td><span class="code-span">${codes[d.char]}</span></td>` : ''}
                </tr>
            `).join('')}
        </tbody>
    `;
    elCustomVisualArea.appendChild(table);
    
    // Add info about compression
    if (codes) {
        const info = document.createElement('div');
        info.className = 'compression-info';
        info.innerHTML = `<p>Tree constructed successfully. Each character is now represented by a variable-length binary string.</p>`;
        elCustomVisualArea.appendChild(info);
    }
}

// --- Visual Helpers ---

function renderTimeline(activities) {
    const container = document.createElement('div');
    container.className = 'timeline-container';
    const maxTime = Math.max(...activities.map(a => a.end)) + 1;
    
    activities.forEach(a => {
        const row = document.createElement('div');
        row.className = 'timeline-row';
        row.innerHTML = `
            <div class="timeline-label">${a.name}</div>
            <div class="timeline-track">
                <div id="bar-${a.name}" class="timeline-bar" style="left: ${(a.start/maxTime)*100}%; width: ${((a.end-a.start)/maxTime)*100}%">
                    ${a.start}-${a.end}
                </div>
            </div>
        `;
        container.appendChild(row);
    });
    elCustomVisualArea.appendChild(container);
}

function renderJobSlots(count, jobs) {
    const container = document.createElement('div');
    container.className = 'timeline-container';
    
    const slotRow = document.createElement('div');
    slotRow.style.display = 'flex';
    slotRow.style.gap = '10px';
    for (let i=0; i<count; i++) {
        const slot = document.createElement('div');
        slot.id = `slot-${i}`;
        slot.className = 'timeline-bar';
        slot.style.position = 'static';
        slot.style.width = '60px';
        slot.style.height = '60px';
        slot.style.opacity = '0.5';
        slot.textContent = `S${i+1}`;
        slotRow.appendChild(slot);
    }
    container.appendChild(slotRow);
    
    const jobList = document.createElement('div');
    jobList.className = 'item-cards';
    jobList.style.marginTop = '30px';
    jobs.forEach(j => {
        jobList.innerHTML += `<div class="item-card"><b>${j.id}</b><br>Profit: ${j.profit}<br>Due: ${j.deadline}</div>`;
    });
    container.appendChild(jobList);
    elCustomVisualArea.appendChild(container);
}

function renderKnapsackUI(items, capacity) {
    elCustomVisualArea.innerHTML = `
        <div class="knapsack-visual">
            <div id="bucket" class="knapsack-bucket"></div>
            <div class="item-cards">
                ${items.map(item => `<div id="card-${item.name}" class="item-card"><b>${item.name}</b><br>V:${item.value} W:${item.weight}<br>Ratio: ${item.ratio.toFixed(1)}</div>`).join('')}
            </div>
        </div>
    `;
}

function fillKnapsack(name, percent, value) {
    const bucket = document.getElementById('bucket');
    const fill = document.createElement('div');
    fill.className = 'knapsack-item-fill';
    
    // Scale height based on actual percentage of the bucket it occupies
    // percent is (fraction of item taken) * 100
    // We need to know the item's weight to calculate its share of the bucket
    // But since this is a simplified visual, let's just use the percent of the item
    // Actually, a better way is to pass the weight taken.
    
    fill.style.height = `${percent * 0.8}%`; // Qualitative fill
    fill.style.background = `hsl(${Math.random()*360}, 60%, 50%)`;
    fill.innerHTML = `<span>${name} (${percent.toFixed(0)}%)</span>`;
    bucket.appendChild(fill);
}

async function runHeuristicAlgorithm() {
    if (isTraversing) return;
    const type = elHeuristicType.value;
    const input = elHeuristicInput.value || PLACEHOLDERS[type];
    
    isTraversing = true;
    clearLog();
    elCustomVisualArea.innerHTML = '';
    elCustomVisualArea.classList.add('active');
    elNetworkArea.style.display = 'none';

    try {
        if (type === 'hill') await solveHillClimbing(input);
        else await solveGenetic(input);
        showMessage('Algorithm Finished', 'success');
    } catch(e) {
        console.error(e);
        showMessage('Check input format!');
    }
    
    isTraversing = false;
}

// --- Hill Climbing (8-Puzzle) ---

async function solveHillClimbing(text) {
    let state = text.trim().split('\n').map(row => row.split(/\s+/).map(Number));
    const goal = [[1,2,3],[4,5,6],[7,8,0]];
    
    addLog("Step 1: Calculating Initial Manhattan Distance...", "highlight");
    renderPuzzle(state, goal);
    
    let currentScore = calculateManhattan(state, goal, true);
    updatePuzzleStats(currentScore);
    await sleep(getDelay());

    let steps = 0;
    while (currentScore > 0 && steps < 50) {
        steps++;
        addLog(`Iteration ${steps}: Exploring all possible next moves...`, 'highlight');
        
        let neighbors = getPuzzleNeighbors(state);
        let neighborhoodData = neighbors.map(n => ({ state: n, score: calculateManhattan(n, goal) }));
        
        // Visualize all neighbors
        renderNeighbors(neighborhoodData, goal);
        await sleep(getDelay());

        // Find the best one among neighbors
        let best = neighborhoodData.reduce((min, n) => n.score < min.score ? n : min, neighborhoodData[0]);
        
        // Highlight best in the UI
        highlightBestNeighbor(best.state);
        addLog(`Evaluating neighbors. Best score found: ${best.score}`);
        await sleep(getDelay());

        if (best.score < currentScore) {
            state = best.state;
            currentScore = best.score;
            renderPuzzle(state, goal);
            updatePuzzleStats(currentScore);
            addLog(`Moving to the highlighted state (Score: ${currentScore})`, "success");
        } else if (best.score === currentScore) {
            // Plateaus: allowed with some chance or specific logic, but let's just move to avoid stuckness
            state = best.state;
            addLog(`Side move to escape plateau (Score: ${currentScore})`);
            renderPuzzle(state, goal);
            updatePuzzleStats(currentScore);
        } else {
            addLog("No better neighbors found. Stuck in Local Optima.", "error");
            break;
        }
        await sleep(getDelay());
    }
    if (currentScore === 0) {
        addLog("GOAL REACHED!", "success");
        showMessage("Success!", "success");
    }
}

function renderNeighbors(neighbors, goal) {
    // Ensure the wrapper exists
    let wrapper = document.getElementById('neighborsWrapper');
    if (!wrapper) {
        wrapper = document.createElement('div');
        wrapper.id = 'neighborsWrapper';
        wrapper.className = 'neighbors-wrapper';
        elCustomVisualArea.appendChild(wrapper);
    }
    
    wrapper.innerHTML = `<div class="neighbors-title">Possible Moves (Neighborhood)</div><div class="neighbors-container"></div>`;
    const container = wrapper.querySelector('.neighbors-container');
    
    neighbors.forEach((n, i) => {
        const mini = document.createElement('div');
        mini.className = 'mini-puzzle';
        mini.id = `neigh-${i}`;
        mini.setAttribute('data-state', JSON.stringify(n.state));
        
        let gridHtml = '<div class="mini-grid">';
        n.state.flat().forEach((val, idx) => {
            const goalVal = [1,2,3,4,5,6,7,8,0][idx];
            let cls = val === 0 ? 'empty' : (val === goalVal ? 'correct' : '');
            gridHtml += `<div class="mini-tile ${cls}">${val === 0 ? '' : val}</div>`;
        });
        gridHtml += '</div>';
        
        mini.innerHTML = `${gridHtml}<div class="mini-score">Score: ${n.score}</div>`;
        container.appendChild(mini);
    });
}

function highlightBestNeighbor(bestState) {
    const container = document.querySelector('.neighbors-container');
    if (!container) return;
    const cards = container.querySelectorAll('.mini-puzzle');
    cards.forEach(card => {
        const state = JSON.parse(card.getAttribute('data-state'));
        if (JSON.stringify(state) === JSON.stringify(bestState)) {
            card.classList.add('best');
        }
    });
}

function calculateManhattan(state, goal, verbose = false) {
    let totalDist = 0;
    const goalPos = {};
    
    // Precompute goal positions
    for (let r=0; r<3; r++) {
        for (let c=0; c<3; c++) goalPos[goal[r][c]] = {r, c};
    }

    for (let r=0; r<3; r++) {
        for (let c=0; c<3; c++) {
            let val = state[r][c];
            if (val !== 0) {
                let target = goalPos[val];
                let d = Math.abs(r - target.r) + Math.abs(c - target.c);
                totalDist += d;
                if (verbose && d > 0) addLog(`Tile ${val} is at (${r},${c}), needs to be at (${target.r},${target.c}). Distance: ${d}`);
            }
        }
    }
    return totalDist;
}

function getPuzzleNeighbors(state) {
    let neighbors = [];
    let r0, c0;
    for (let r=0; r<3; r++) {
        for (let c=0; c<3; c++) { if (state[r][c] === 0) { r0 = r; c0 = c; } }
    }
    const moves = [[0,1],[0,-1],[1,0],[-1,0]];
    for (let [dr, dc] of moves) {
        let nr = r0 + dr, nc = c0 + dc;
        if (nr >=0 && nr < 3 && nc >= 0 && nc < 3) {
            let newState = state.map(row => [...row]);
            newState[r0][c0] = newState[nr][nc];
            newState[nr][nc] = 0;
            neighbors.push(newState);
        }
    }
    return neighbors;
}

function renderPuzzle(state, goal) {
    elCustomVisualArea.innerHTML = '<div class="puzzle-grid"></div><div id="pStats" class="puzzle-stats"></div>';
    const grid = elCustomVisualArea.querySelector('.puzzle-grid');
    
    const goalPos = {};
    for (let r=0; r<3; r++) {
        for (let c=0; c<3; c++) goalPos[goal[r][c]] = {r, c};
    }

    for (let r=0; r<3; r++) {
        for (let c=0; c<3; c++) {
            const val = state[r][c];
            const tile = document.createElement('div');
            tile.className = `puzzle-tile ${val === 0 ? 'empty' : ''}`;
            
            const target = goalPos[val];
            const isCorrect = (r === target.r && c === target.c && val !== 0);
            if (isCorrect) tile.classList.add('correct');
            
            tile.innerHTML = `
                <div class="tile-num">${val === 0 ? '' : val}</div>
                ${val !== 0 ? `<div class="tile-coords">(${r},${c}) → (${target.r},${target.c})</div>` : ''}
            `;
            grid.appendChild(tile);
        }
    }
}

async function runHeuristicAlgorithm() {
    if (isTraversing) return;
    const type = elHeuristicType.value;
    const input = elHeuristicInput.value || PLACEHOLDERS[type];
    
    isTraversing = true;
    clearLog();
    elCustomVisualArea.innerHTML = '';
    elCustomVisualArea.classList.add('active');
    elNetworkArea.style.display = 'none';

    try {
        if (type === 'hill') await solveHillClimbing(input);
        else await solveGenetic(input);
        showMessage('Algorithm Finished', 'success');
    } catch(e) {
        console.error(e);
        showMessage('Check input format!');
    }
    
    isTraversing = false;
}

// --- Hill Climbing (8-Puzzle) ---

async function solveHillClimbing(text) {
    let state = text.trim().split('\n').map(row => row.split(/\s+/).map(Number));
    const goal = [[1,2,3],[4,5,6],[7,8,0]];
    
    addLog("Step 1: Calculating Initial Manhattan Distance...", "highlight");
    renderPuzzle(state, goal);
    
    let currentScore = calculateManhattan(state, goal, true);
    updatePuzzleStats(currentScore);
    await sleep(getDelay());

    let steps = 0;
    while (currentScore > 0 && steps < 50) {
        steps++;
        addLog(`Iteration ${steps}: Exploring all possible next moves...`, 'highlight');
        
        let neighbors = getPuzzleNeighbors(state);
        let neighborhoodData = neighbors.map(n => ({ state: n, score: calculateManhattan(n, goal) }));
        
        // Visualize all neighbors
        renderNeighbors(neighborhoodData, goal);
        await sleep(getDelay());

        // Find the best one among neighbors
        let best = neighborhoodData.reduce((min, n) => n.score < min.score ? n : min, neighborhoodData[0]);
        
        // Highlight best in the UI
        highlightBestNeighbor(best.state);
        addLog(`Evaluating neighbors. Best score found: ${best.score}`);
        await sleep(getDelay());

        if (best.score < currentScore) {
            state = best.state;
            currentScore = best.score;
            renderPuzzle(state, goal);
            updatePuzzleStats(currentScore);
            addLog(`Moving to the highlighted state (Score: ${currentScore})`, "success");
        } else if (best.score === currentScore) {
            // Plateaus: allowed with some chance or specific logic, but let's just move to avoid stuckness
            state = best.state;
            addLog(`Side move to escape plateau (Score: ${currentScore})`);
            renderPuzzle(state, goal);
            updatePuzzleStats(currentScore);
        } else {
            addLog("No better neighbors found. Stuck in Local Optima.", "error");
            break;
        }
        await sleep(getDelay());
    }
    if (currentScore === 0) {
        addLog("GOAL REACHED!", "success");
        showMessage("Success!", "success");
    }
}

function renderNeighbors(neighbors, goal) {
    // Ensure the wrapper exists
    let wrapper = document.getElementById('neighborsWrapper');
    if (!wrapper) {
        wrapper = document.createElement('div');
        wrapper.id = 'neighborsWrapper';
        wrapper.className = 'neighbors-wrapper';
        elCustomVisualArea.appendChild(wrapper);
    }
    
    wrapper.innerHTML = `<div class="neighbors-title">Possible Moves (Neighborhood)</div><div class="neighbors-container"></div>`;
    const container = wrapper.querySelector('.neighbors-container');
    
    neighbors.forEach((n, i) => {
        const mini = document.createElement('div');
        mini.className = 'mini-puzzle';
        mini.id = `neigh-${i}`;
        mini.setAttribute('data-state', JSON.stringify(n.state));
        
        let gridHtml = '<div class="mini-grid">';
        n.state.flat().forEach((val, idx) => {
            const goalVal = [1,2,3,4,5,6,7,8,0][idx];
            let cls = val === 0 ? 'empty' : (val === goalVal ? 'correct' : '');
            gridHtml += `<div class="mini-tile ${cls}">${val === 0 ? '' : val}</div>`;
        });
        gridHtml += '</div>';
        
        mini.innerHTML = `${gridHtml}<div class="mini-score">Score: ${n.score}</div>`;
        container.appendChild(mini);
    });
}

function highlightBestNeighbor(bestState) {
    const container = document.querySelector('.neighbors-container');
    if (!container) return;
    const cards = container.querySelectorAll('.mini-puzzle');
    cards.forEach(card => {
        const state = JSON.parse(card.getAttribute('data-state'));
        if (JSON.stringify(state) === JSON.stringify(bestState)) {
            card.classList.add('best');
        }
    });
}

function calculateManhattan(state, goal, verbose = false) {
    let totalDist = 0;
    const goalPos = {};
    
    // Precompute goal positions
    for (let r=0; r<3; r++) {
        for (let c=0; c<3; c++) goalPos[goal[r][c]] = {r, c};
    }

    for (let r=0; r<3; r++) {
        for (let c=0; c<3; c++) {
            let val = state[r][c];
            if (val !== 0) {
                let target = goalPos[val];
                let d = Math.abs(r - target.r) + Math.abs(c - target.c);
                totalDist += d;
                if (verbose && d > 0) addLog(`Tile ${val} is at (${r},${c}), needs to be at (${target.r},${target.c}). Distance: ${d}`);
            }
        }
    }
    return totalDist;
}

function getPuzzleNeighbors(state) {
    let neighbors = [];
    let r0, c0;
    for (let r=0; r<3; r++) {
        for (let c=0; c<3; c++) { if (state[r][c] === 0) { r0 = r; c0 = c; } }
    }
    const moves = [[0,1],[0,-1],[1,0],[-1,0]];
    for (let [dr, dc] of moves) {
        let nr = r0 + dr, nc = c0 + dc;
        if (nr >=0 && nr < 3 && nc >= 0 && nc < 3) {
            let newState = state.map(row => [...row]);
            newState[r0][c0] = newState[nr][nc];
            newState[nr][nc] = 0;
            neighbors.push(newState);
        }
    }
    return neighbors;
}

function renderPuzzle(state, goal) {
    elCustomVisualArea.innerHTML = '<div class="puzzle-grid"></div><div id="pStats" class="puzzle-stats"></div>';
    const grid = elCustomVisualArea.querySelector('.puzzle-grid');
    
    const goalPos = {};
    for (let r=0; r<3; r++) {
        for (let c=0; c<3; c++) goalPos[goal[r][c]] = {r, c};
    }

    for (let r=0; r<3; r++) {
        for (let c=0; c<3; c++) {
            const val = state[r][c];
            const tile = document.createElement('div');
            tile.className = `puzzle-tile ${val === 0 ? 'empty' : ''}`;
            
            const target = goalPos[val];
            const isCorrect = (r === target.r && c === target.c && val !== 0);
            if (isCorrect) tile.classList.add('correct');
            
            tile.innerHTML = `
                <div class="tile-num">${val === 0 ? '' : val}</div>
                ${val !== 0 ? `<div class="tile-coords">(${r},${c}) → (${target.r},${target.c})</div>` : ''}
            `;
            grid.appendChild(tile);
        }
    }
}

function updatePuzzleStats(score) {
    const stats = document.getElementById('pStats');
    stats.innerHTML = `<div>Total Manhattan Distance (Cost)</div><div class="heuristic-score">${score}</div>`;
}

// --- Genetic Algorithm (0/1 Knapsack) ---

async function solveGenetic(text) {
    const popSize = parseInt(elGAPopSize.value) || 6;
    const mutationRate = (parseInt(elGAMutation.value) || 10) / 100;
    const maxGens = parseInt(document.getElementById('gaGens').value) || 3;
    const targetY = parseFloat(document.getElementById('gaTarget').value) || 44.1;
    const coeffsLine = document.getElementById('gaCoeffs').value || "4 -2 7 5 11 1";
    const coeffs = coeffsLine.trim().split(/\s+/).map(Number);

    let population = text.trim().split('\n').map(line => {
        return { genes: line.split(/\s+/).map(Number), yPrime: 0, fitness: 0, error: 0 };
    });

    while (population.length < popSize) {
        let genes = coeffs.map(() => (Math.random() * 20 - 10).toFixed(1) * 1);
        population.push({ genes, yPrime: 0, fitness: 0, error: 0 });
    }

    addLog(`Running Genetic Optimization for Target: ${targetY}`, "highlight");
    
    for (let gen = 0; gen <= maxGens; gen++) {
        // --- STEP 1: EVALUATION ---
        population.forEach(ind => {
            ind.yPrime = ind.genes.reduce((sum, g, i) => sum + (g * (coeffs[i] || 0)), 0);
            ind.error = Math.abs(targetY - ind.yPrime);
            ind.fitness = 1 / (ind.error + 0.0001);
        });
        population.sort((a,b) => b.fitness - a.fitness);
        
        await renderGA(population, gen, maxGens, targetY, coeffs);
        addLog(`Generation ${gen} Evaluated. Best Error: ${population[0].error.toFixed(3)}`, "highlight");
        await sleep(getDelay());

        if (gen === maxGens) break;

        // --- STEP 2: SELECTION (Mating Pool) ---
        addLog(`Step 2: Selecting top parents for Mating Pool...`, "success");
        await highlightMatingPool();
        await sleep(getDelay() * 1.5);

        // --- STEP 3: CROSSOVER & MUTATION ---
        let nextPop = [];
        nextPop.push({...population[0]}); // Elitism
        
        for (let i = 1; i < popSize; i++) {
            let p1 = population[Math.floor(Math.random() * 3)];
            let p2 = population[Math.floor(Math.random() * 3)];
            
            // Randomly select split point between 1 and length-1
            let split = Math.floor(Math.random() * (coeffs.length - 1)) + 1;
            let childGenes = p1.genes.slice(0, split).concat(p2.genes.slice(split));
            
            // Visual feedback
            if (i === 1) {
                await renderCrossoverVisual(p1, p2, childGenes, split);
                addLog(`Crossover Point: ${split}. ${split} items taken from Parent 1, the rest from Parent 2.`);
            }

            // Mutation
            childGenes = childGenes.map(g => Math.random() < mutationRate ? (g + (Math.random() * 2 - 1)).toFixed(1) * 1 : g);
            nextPop.push({ genes: childGenes, yPrime: 0, fitness: 0, error: 0 });
        }
        
        population = nextPop;
        await sleep(getDelay());
    }
}

async function renderGA(pop, gen, max, target, coeffs) {
    const best = pop[0];
    
    // Create equation string dynamically
    let eqStr = coeffs.map((c, i) => `(${c}*W${i+1})`).join(' + ');
    let mathStr = coeffs.map((c, i) => `(${c} * ${(best.genes[i] || 0).toFixed(1)})`).join(' + ');
    
    elCustomVisualArea.innerHTML = `
        <div class="ga-header">
            <h3>Generation ${gen} / ${max}</h3>
            <div class="equation-hint"><b>Target Equation:</b> Y' = ${eqStr}</div>
            <div class="math-breakdown">
                <strong>Best Solution Detail (W₁..W${coeffs.length}):</strong><br>
                Y' = ${mathStr} = <span class="highlight-val">${best.yPrime.toFixed(2)}</span><br>
                Error = |${target} - ${best.yPrime.toFixed(2)}| = <span class="highlight-err">${best.error.toFixed(2)}</span>
            </div>
        </div>
        <div class="ga-table-container">
            <table class="genetic-table">
                <thead>
                    <tr>
                        <th colspan="${coeffs.length}">Chromosomes (Weights)</th>
                        <th>Y'</th>
                        <th>Fitness</th>
                    </tr>
                </thead>
                <tbody id="gaBody">
                    ${pop.map((ind, i) => `
                        <tr class="ga-row ${i < 3 ? 'parent-candidate' : ''}">
                            ${ind.genes.map(g => `<td>${(g || 0).toFixed(1)}</td>`).join('')}
                            <td class="y-prime-val ${ind.error < 1 ? 'goal-near' : ''}">${ind.yPrime.toFixed(2)}</td>
                            <td class="fitness-val">${ind.fitness.toFixed(4)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
        <div id="crossoverArea"></div>
    `;
}

async function highlightMatingPool() {
    const rows = document.querySelectorAll('.ga-row');
    rows.forEach((row, i) => {
        if (i < 3) row.classList.add('selected-parent');
    });
}

async function renderCrossoverVisual(p1, p2, child, split) {
    const area = document.getElementById('crossoverArea');
    if (!area) return;
    
    area.innerHTML = `
        <div class="crossover-viz">
            <h4>Mating Process (Example)</h4>
            <div class="parents-row">
                <div class="parent-box p1">P1: [${p1.genes.slice(0, split).join(', ')} | ${p1.genes.slice(split).join(', ')}]</div>
                <div class="plus-sign">+</div>
                <div class="parent-box p2">P2: [${p2.genes.slice(0, split).join(', ')} | ${p2.genes.slice(split).join(', ')}]</div>
            </div>
            <div class="arrow-down">↓ Crossover at index ${split} ↓</div>
            <div class="child-box">Child: [${child.slice(0, split).join(', ')} | ${child.slice(split).join(', ')}]</div>
        </div>
    `;
    await sleep(1500); // Give time to read
}

// Initial Run
init();
