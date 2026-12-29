// Run with node game.test.cjs. No packages or changes to the shipped HTML.
const assert = require('node:assert/strict');
const html = require('node:fs').readFileSync(__dirname + '/main.html','utf8');
const script = html.split('<script>')[1].split('</script>')[0];
const timers = [];
const data = new Map();
const storage = {getItem:k=>data.get(k), setItem:(k,v)=>data.set(k,v)};
const button = {dataset:{power:'delete'},querySelector:()=>({}),classList:{toggle(){}}};
const document = {addEventListener(){},querySelectorAll:()=>[button]};
let seed = 47;
const rng = Object.create(Math);
rng.random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;

// Inject fixtures inside the game's closure so tests exercise the actual rules.
async function tests(){
  let combos=0, doubles=0;
  reward = (label='')=>{
    if(label.includes('Combo')) combos++;
    if(label.includes('words')) doubles++;
  };
  dismissPowerHint = restoreScreen = updateControls = ()=>{};
  afterMotion = (spawning, done)=>timers.push(done);
  function settle(){ while(timers.length) timers.shift()(); }
  render = updateNextUI = updateBestUI = showToast = bumpBoard = showGameOver = ()=>{};
  updateScoreUI = ()=>{};
  function board(pattern){
    assert.equal(pattern.length,16);
    timers.length = 0;
    init();
    grid = emptyGrid();
    tiles = {};
    nextId = 1;
    spawnHistory = [];
    [...pattern].forEach((l,i)=>{if(l!=='.') placeNewTile(l,i>>2,i%4)});
    nextLetter = 'e';
  }
  function row(i){return grid[i].map(id=>tiles[id]?.letter || '.').join('')}
  assert.equal(WORD_SET.size,4030);
  assert.equal(WORDS_RAW.split(' ').length,WORD_SET.size);
  for(const w of WORD_SET) assert.match(w,/^[a-z]{4}$/);
  board('gamea...m...e...');
  const cross = scanAndClearWords();
  assert.equal(cross.pointsGained,440);
  assert.equal(cross.clearedIds.length,7);
  board('zzzz............');
  assert.equal(scanAndClearWords().pointsGained,0);
  board('a.b............c');
  completeAnchor(2);
  assert.deepEqual(compactLineIds(grid[0],false),[null,1,2,null]);
  assert.deepEqual(compactLineIds(grid[0],true),[1,null,2,null]);
  board('ab..............');
  move('left');
  assert.equal(nextId,3);
  move('right');
  settle();
  assert.equal(row(0).slice(2),'ab');
  assert.equal(nextId,4);
  board('btrklopqisdufvwn');
  uses = {anchor:0,swap:0,delete:1};
  activatePower('swap');
  onTileClick(1);
  onTileClick(6);
  assert.equal(uses.swap,0);
  onTileClick(2);
  settle();
  assert.equal(gameOver,true);
  assert.equal(row(0),'tbrk');
  board('.catlopqisdufvwn');
  nextLetter='s';
  uses={anchor:1,swap:1,delete:1};
  updatePowerUI();
  assert.ok(button.disabled);
  move('left');
  timers.shift()();
  assert.equal(row(0),'cats');
  assert.equal(score,0);
  settle();
  assert.equal(score,220);
  assert.equal(gameOver,false);
  assert.equal(button.disabled,false);
  assert.equal(row(0),'....');
  init();
  timers.forEach(fn=>fn());
  assert.equal(Object.keys(tiles).length,2);
  board('acts............');
  nextLetter='g';
  completeSwap(1,2);
  assert.equal(score,0);
  assert.equal(row(0),'cats');
  settle();
  assert.equal(score,220);
  assert.equal(getEmptyCells().length,15);
  assert.equal(boardLetterCounts().g,1);
  board('ab..............');
  completeDelete(1);
  completeDelete(2);
  assert.equal(uses.delete,1);
  assert.equal(getEmptyCells().length,15);
  init();
  timers.forEach(fn=>fn());
  assert.ok(tiles[1]);
  board('a...............');
  assert.ok(!canUse('anchor'));
  board('ab..............');
  for(const type of Object.keys(uses)) assert.equal(nextPowerCost(type),0);
  completeAnchor(1);
  assert.equal(nextPowerCost('anchor'),40);
  assert.equal(nextPowerCost('delete'),0);
  assert.equal(nextPowerCost('swap'),0);
  move('left');
  assert.equal(anchoredId,1);
  move('right');
  settle();
  assert.equal(anchoredId,null);
  assert.equal(grid[0][0],1);
  undo();
  assert.equal(anchoredId,1);
  onTileClick(1);
  assert.equal(anchoredId,null);
  assert.equal(uses.anchor,0);
  score=200;
  uses.anchor=2;
  completeAnchor(1);
  assert.equal(score,120);
  onTileClick(1);
  assert.equal(uses.anchor,2);
  assert.equal(score,200);
  assert.equal(nextPowerCost('anchor'),80);
  undo();
  assert.equal(score,120);
  assert.equal(anchoredId,1);
  assert.equal(uses.anchor,3);
  board('actsagtm........');
  streak=1;
  completeSwap(1,2);
  settle();
  assert.equal(score,440);
  assert.equal(streak,2);
  assert.equal(nextPowerCost('swap'),60);
  assert.equal(nextPowerCost('delete'),0);
  completeDelete(5);
  assert.equal(streak,2);
  assert.equal(nextPowerCost('delete'),100);
  completeDelete(6);
  assert.equal(score,340);
  assert.equal(nextPowerCost('delete'),200);
  board('actsagme........');
  completeSwap(1,2);
  settle();
  assert.equal(streak,1);
  completeSwap(5,6);
  settle();
  assert.equal(score,220-60+440);
  assert.equal(streak,2);
  assert.equal(uses.swap,2);
  undo();
  assert.equal(streak,1);
  assert.equal(score,220);
  assert.equal(uses.swap,1);
  board('cat.............');
  assert.ok(completions.get('cat').has('s'));
  assert.ok(boardWeights(boardLetterCounts()).s > SPAWN_WEIGHT.s);
  board('bcdf............');
  assert.ok(boardWeights(boardLetterCounts()).a > SPAWN_WEIGHT.a);
  board('aeio............');
  assert.ok(boardWeights(boardLetterCounts()).a < SPAWN_WEIGHT.a);
  board('cg...axatdm.sbe.');
  completeAnchor(2);
  move('left');
  assert.ok(resolving);
  assert.equal(score,0);
  assert.equal(tiles[1].state,'normal');
  timers.shift()(); // first slide lands
  assert.equal(score,220);
  const survivors = grid.flat().filter(Boolean).map(id=>[id,tiles[id].r,tiles[id].c]);
  timers.shift()(); // clear ends without another slide
  assert.equal(score,220);
  assert.equal(tiles[2].state,'normal');
  settle();
  assert.equal(score,220); // CATS only
  for(const [id,r,c] of survivors) assert.equal(grid[r][c],id);
  assert.equal(grid.flat().filter(Boolean).length,survivors.length+1);
  assert.equal(streak,1);
  board('game.a...m...e..');
  move('left');
  assert.equal(score,0);
  timers.shift()();
  assert.equal(score,660); // two crossing GAME lines
  init();
  settle();
  assert.equal(nextId,3);
  for(const n of [1,2,3,4,5,6,7,8,9,10,11,12]){
    board('.catlopqisdufvwn');
    nextLetter='s';
    streak=n-1;
    move('left');
    settle();
    assert.equal(score,220*Math.min(10,n));
  }
  board('ab..............');
  streak=2;
  move('left');
  assert.equal(streak,2);
  move('right');
  settle();
  assert.equal(streak,0);
  assert.equal(letterValue('c'),80);
  board('.catlopqisdufvwn');
  nextLetter='s';
  streak=1;
  move('left');
  settle();
  assert.equal(receipt[0].gain,440);
  assert.equal(receipt[0].combo,2);
  const preview=nextLetter;
  undo();
  assert.equal(row(0),'.cat');
  assert.equal(streak,1);
  assert.equal(score,0);
  assert.equal(nextLetter,'s');
  assert.equal(previous,null);
  move('left');
  settle();
  assert.equal(nextLetter,preview);
  board('ab..............');
  uses={anchor:1,swap:1,delete:1};
  score=100;
  completeDelete(1);
  undo();
  settle();
  assert.equal(row(0),'ab..');
  assert.equal(uses.delete,1);
  assert.equal(score,100);
  completeAnchor(1);
  undo();
  assert.equal(anchoredId,null);
  assert.ok(!tiles[1].anchored);
  board('btrklopqisdufvwn');
  uses = {anchor:0,swap:0,delete:1};
  completeSwap(1,2);
  settle();
  assert.ok(gameOver);
  move('left');
  undo();
  assert.equal(row(0),'btrk');
  assert.ok(!gameOver);
  assert.equal(uses.swap,0);
  board('ab..............');
  move('right');
  settle();
  const repeated=JSON.stringify(grid);
  undo();
  move('right');
  settle();
  assert.equal(JSON.stringify(grid),repeated);
  localStorage.setItem('flipfour-highscore','510');
  loadHighScore();
  assert.equal(localStorage.getItem(BEST_KEY),'510');
  await importLegacyBest();
  assert.equal(highScore,620);
  highScore=0;
  loadHighScore();
  assert.equal(highScore,620);
  localStorage.getItem=()=>{throw Error('blocked')};
  loadHighScore();
  saveHighScore();
  assert.equal(highScore,620);
  console.log('Regression checks passed');

  combos=doubles=0;
  resetSeed();
  const runs=5000, counts={};
  let moves=0, scored=0, vowels=0, points=0;
  for(let i=0;i<runs;i++){
    timers.length=0;
    init();
    let attempts=0;
    while(!isBoardFull()){
      assert.ok(++attempts<500);
      const before=nextId, letter=nextLetter;
      move(['left','right','up','down'][Math.floor(Math.random()*4)]);
      settle();
      if(before===nextId) continue;
      moves++;
      counts[letter]=(counts[letter]||0)+1;
      if(VOWELS.has(letter)) vowels++;
      for(const [r,line] of grid.entries()) line.forEach((id,c)=>{
        if(id!==null){
          assert.equal(tiles[id].r,r);
          assert.equal(tiles[id].c,c);
          assert.equal(tiles[id].state,'normal');
        }
      });
      assert.ok(Object.values(boardLetterCounts()).every(n=>n<=2));
      assert.equal(scanAndClearWords().pointsGained,0);
    }
    if(score) scored++;
    points+=score;
  }
  console.log({runs,moves,scored,combos,doubles,meanScore:points/runs,vowelShare:vowels/moves,counts});

  // Exercise all powers and independent prices until no legal rescue remains.
  resetSeed();
  for(mode of ['Classic','Easy']){
  const spent={anchor:0,swap:0,delete:0};
  const games=1000;
  let actions=0;
  for(let i=0;i<games;i++){
    init();
    let steps=0;
    while(!gameOver){
      assert.ok(++steps<1000);
      const ids=grid.flat().filter(id=>id && !tiles[id].locked);
      const pick=list=>list[Math.floor(Math.random()*list.length)];
      if(!canSlide()){
        if(anchoredId!==null) onTileClick(anchoredId);
        else if(canUse('swap')){
          const a=pick(ids.filter(n=>ids.some(id=>Math.abs(tiles[n].r-tiles[id].r)+Math.abs(tiles[n].c-tiles[id].c)===1)));
          const b=pick(ids.filter(id=>Math.abs(tiles[a].r-tiles[id].r)+Math.abs(tiles[a].c-tiles[id].c)===1));
          activatePower('swap');
          onTileClick(a);
          onTileClick(b);
        }else{
          assert.ok(canUse('delete'));
          activatePower('delete');
          onTileClick(pick(ids));
        }
      }else if(canUse('anchor') && Math.random()<.08){
        activatePower('anchor');
        onTileClick(pick(ids));
      }else move(pick(['left','right','up','down']));
      settle();
      assert.ok(score>=0 && !resolving);
    }
    assert.ok(!canSlide() && !canUse('swap') && !canUse('delete'));
    actions+=steps;
    for(const key of Object.keys(spent)) spent[key]+=uses[key];
  }
  console.log({mode,games,actions,spent});
  }

  mode='Easy';
  board('....cats.er.....');
  for(const id of [2,3,5,6]) if(tiles[id]) tiles[id].locked=true;
  assert.equal(scanAndClearWords().pointsGained,220);
  assert.equal(row(1),'.at.');
  for(const key of centers){
    for(const pair of [key.slice(0,2),key.slice(2),key[0]+key[2],key[1]+key[3]]){
      assert.ok([...WORD_SET].filter(w=>w.slice(1,3)===pair).length>=36);
    }
  }
  resetSeed();
  let easyScored=0,easyMoves=0,easyPoints=0;
  for(let i=0;i<runs;i++){
    init();
    const center=[grid[1][1],grid[1][2],grid[2][1],grid[2][2]];
    let steps=0;
    while(!isBoardFull() && canSlide()){
      assert.ok(++steps<1000);
      move(['left','right','up','down'][Math.floor(Math.random()*4)]);
      settle();
      assert.deepEqual([grid[1][1],grid[1][2],grid[2][1],grid[2][2]],center);
      assert.equal(scanAndClearWords().pointsGained,0);
    }
    easyMoves+=run.moves;
    easyPoints+=score;
    if(score) easyScored++;
  }
  console.log({runs,easyScored,easyMoves,easyMean:easyPoints/runs});
  run={words:['GAME','CATS'],best:440,moves:3,peak:2};
  archive();archive();
  assert.equal(stats().games,1);
  assert.equal(stats().words,2);
  assert.equal(stats().bestMove,440);
  unarchive();
  assert.equal(stats().games,0);
  assert.equal(stats().words,0);
  console.log('Mode and archive checks passed');
}
const run = new Function('assert','document','localStorage','window','Math','setTimeout','timers','resetSeed','button',
  'return '+script.trim().replace(/\}\)\(\);$/,'return ('+tests.toString()+')();})();'));
run(assert,document,storage,{storage:{get:async()=>({value:'620'})}},rng,fn=>timers.push(fn),timers,()=>{seed=47},button)
  .catch(error=>{console.error(error);process.exitCode=1});

