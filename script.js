// ===============================
// Missão Espacial (Tema Claro) + Decoração Espacial
// ===============================
(function(){
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));

  const formatCPF = (v) => v.replace(/\D/g,'').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,'$1-$2').slice(0,14);
  const validateCPF = (cpfRaw) => {
    let cpf = cpfRaw.replace(/\D/g,'');
    if (!cpf || cpf.length !== 11) return false;
    if (/^(\d){10}$/.test(cpf)) return false;
    const calc = (slice) => { let sum=0; for(let i=0;i<slice;i++) sum += parseInt(cpf[i]) * (slice+1-i); let mod=(sum*10)%11; return mod===10?0:mod; };
    const dv1 = calc(9), dv2 = calc(10);
    return dv1===parseInt(cpf[9]) && dv2===parseInt(cpf[10]);
  };

  const STAGES = [
    { id:1, title:'Fase 1 — Leilão', prompt:'“O valor do leilão é usado para ___ ou ___ a dívida do financiamento.”', blanks:2, options:['quitar','amortizar','renovar','transferir'], correct:['quitar','amortizar'], acceptAnyOrder:true, correctSentence:'“O valor do leilão é usado para quitar ou amortizar a dívida do financiamento.”' },
    { id:2, title:'Fase 2 — Entrega Amigável', prompt:'“A Entrega Amigável com Amortização é uma alternativa oferecida ao cliente que está com dificuldades para manter o ___ do financiamento.”', blanks:1, options:['pagamento','prazo','valor','contrato'], correct:['pagamento'], correctSentence:'“A Entrega Amigável com Amortização é uma alternativa oferecida ao cliente que está com dificuldades para manter o pagamento do financiamento.”' },
    { id:3, title:'Fase 3 — Situação do CPF', prompt:'“Se o CPF do cliente estiver negativado, a restrição será removida em até ___ dias úteis após a entrega do veículo.”', blanks:1, options:['2','5','10','15'], correct:['5'], correctSentence:'“Se o CPF do cliente estiver negativado, a restrição será removida em até 5 dias úteis após a entrega do veículo.”' },
    { id:4, title:'Fase 4 — Registro no SCR', prompt:'“No SCR, a restrição permanece ativa até que o veículo seja ___ e o cliente quite o valor restante da dívida.”', blanks:1, options:['avaliado','vendido','devolvido','transferido'], correct:['vendido'], correctSentence:'“No SCR, a restrição permanece ativa até que o veículo seja vendido e o cliente quite o valor restante da dívida.”' },
  ];

  const state = { current:0, score:0, lives:3, answers:[], name:'', cpf:'' };

  const setLives = () => { const hearts='❤️'.repeat(state.lives)+'🖤'.repeat(3-state.lives); $('#hud-lives').textContent = hearts; };
  const setScore = () => $('#hud-score').textContent = `Pontos: ${state.score}`;
  const setLevel = () => $('#hud-level').textContent = `Fase ${state.current+1}/${STAGES.length}`;
  const setProgress = () => { $('#progress-bar').style.width = `${(state.current/STAGES.length)*100}%`; };
  const swapScreen = (id) => { $$('.screen').forEach(s=>s.classList.remove('active')); $(id).classList.add('active'); };

  function renderStage(){
    const stage = STAGES[state.current];
    $('#stage-title').textContent = `🌌 ${stage.title}`;
    $('#sentence').innerHTML = '';
    $('#options-bank').innerHTML = '';
    $('#feedback').textContent = '';
    $('#feedback').className = 'feedback';

    const parts = stage.prompt.split('___');
    const sentenceEl = $('#sentence');
    let idxBlank = 0;
    parts.forEach((part,i)=>{
      const span=document.createElement('span');
      span.textContent = part.replace(/^\s+|\s+$/g, (m)=> m?' ':'');
      sentenceEl.appendChild(span);
      if(i<parts.length-1){
        const blank=document.createElement('div');
        blank.className='blank'; blank.dataset.slot=idxBlank; blank.setAttribute('role','button'); blank.setAttribute('aria-label',`Lacuna ${idxBlank+1}`); blank.tabIndex=0;
        sentenceEl.appendChild(blank); idxBlank++;
      }
    });

    stage.options.forEach((opt)=>{
      const token=document.createElement('div'); token.className='token'; token.textContent=opt; token.draggable=true; token.dataset.value=opt;
      token.addEventListener('dragstart', onDragStart); token.addEventListener('dblclick', ()=>quickPlace(token));
      $('#options-bank').appendChild(token);
    });

    $$('.blank').forEach(b=>{ b.addEventListener('dragover', e=>e.preventDefault()); b.addEventListener('drop', onDropToBlank); b.addEventListener('click', ()=>quickPlace(b)); });
    $('#options-bank').addEventListener('dragover', e=>e.preventDefault());
    $('#options-bank').addEventListener('drop', onDropToBank);

    setLevel(); setProgress();
  }

  function onDragStart(e){ e.dataTransfer.setData('text/plain', e.target.dataset.value); try{ e.dataTransfer.setDragImage(e.target, 10, 10);}catch{} e.target.classList.add('dragging'); }
  function findToken(value){ return $$('.token').find(t=>t.dataset.value===value && !t.classList.contains('in-blank')); }
  function onDropToBlank(e){ e.preventDefault(); const value=e.dataTransfer.getData('text/plain'); if(!value) return; const token=findToken(value)||$$('.token.in-blank').find(t=>t.dataset.value===value); if(!token) return; if(e.currentTarget.firstChild){ const prev=e.currentTarget.firstChild; prev.classList.remove('in-blank'); $('#options-bank').appendChild(prev);} e.currentTarget.classList.add('filled'); token.classList.add('in-blank'); e.currentTarget.appendChild(token); }
  function onDropToBank(e){ e.preventDefault(); const value=e.dataTransfer.getData('text/plain'); if(!value) return; const token=$$('.token.in-blank').find(t=>t.dataset.value===value); if(token){ token.classList.remove('in-blank'); token.parentElement?.classList?.remove('filled'); $('#options-bank').appendChild(token);} }

  function quickPlace(el){
    if(el.classList.contains('token')){ const blank=$$('.blank').find(b=>!b.firstChild); if(blank){ blank.classList.add('filled'); el.classList.add('in-blank'); blank.appendChild(el);} }
    else if(el.classList.contains('blank')){ if(!el.firstChild){ const token=$('#options-bank .token'); if(token){ el.classList.add('filled'); token.classList.add('in-blank'); el.appendChild(token);} } else { const child=el.firstChild; child.classList.remove('in-blank'); el.classList.remove('filled'); $('#options-bank').appendChild(child);} }
  }

  function getGivenAnswers(){ return $$('.blank').map(b=> b.firstChild ? b.firstChild.dataset.value : null); }

  function checkStage(){
    const stage=STAGES[state.current];
    const given=getGivenAnswers();
    if(given.some(g=>g===null)){ showFeedback('Preencha todas as lacunas antes de verificar. ✍️','err'); return; }
    let correct=false;
    if(stage.blanks===1){ correct = given[0]===stage.correct[0]; }
    else{ correct = stage.acceptAnyOrder ? ([...given].sort().join('|') === [...stage.correct].sort().join('|')) : given.every((g,i)=>g===stage.correct[i]); }
    if(correct){ state.score+=100; showFeedback('⭐ Correto! +100 pontos.','ok'); pushAnswer(true,given); setScore(); setTimeout(nextStage,800); }
    else{ state.lives-=1; setLives(); pushAnswer(false,given); if(state.lives<=0){ showFeedback('❌ Resposta incorreta e suas vidas acabaram. Encerrando missão...','err'); setTimeout(endGame,900);} else { showFeedback(`❌ Resposta incorreta. Tente novamente! Vidas restantes: ${state.lives}`,'err'); } }
  }

  function pushAnswer(correct,given){ state.answers[state.current] = { stageId: STAGES[state.current].id, title: STAGES[state.current].title, prompt: STAGES[state.current].prompt, given:[...given], correct }; }
  function showFeedback(msg,kind){ const fb=$('#feedback'); fb.textContent=msg; fb.className=`feedback ${kind==='ok'?'ok':'err'}`; }
  function nextStage(){ if(state.current<STAGES.length-1){ state.current++; renderStage(); } else { endGame(); } }
  function clearBlanks(){ $$('.blank').forEach(b=>{ if(b.firstChild){ b.firstChild.classList.remove('in-blank'); $('#options-bank').appendChild(b.firstChild);} b.classList.remove('filled'); }); $('#feedback').textContent=''; $('#feedback').className='feedback'; }

  function endGame(){
    $('#progress-bar').style.width='100%';
    const review=$('#answers-review'); review.innerHTML='';
    STAGES.forEach((stg,i)=>{ const item=document.createElement('div'); const ans=state.answers[i]; const wasCorrect=ans?.correct||false; item.className=`item ${wasCorrect?'correct':'wrong'}`; const given=ans?.given?.filter(Boolean)?.join(' / ')||'-'; item.innerHTML=`<h4>${stg.title}</h4><p><strong>Sua resposta:</strong> ${given}</p><p><strong>Forma correta:</strong> ${stg.correctSentence}</p>`; review.appendChild(item); });
    $('#summary-player').textContent = `Piloto: ${state.name} | CPF: ${state.cpf}`;
    $('#summary-score').textContent = `Pontuação final: ${state.score}`;
    swapScreen('#screen-end');
  }

  function startGame(name,cpf){ state.current=0; state.score=0; state.lives=3; state.answers=[]; state.name=name; state.cpf=cpf; $('#hud-player').textContent=`👩‍🚀 Piloto: ${state.name}`; $('#hud-cpf').textContent=`🆔 CPF: ${state.cpf}`; setScore(); setLives(); setLevel(); setProgress(); swapScreen('#screen-game'); renderStage(); }
  function restart(){ swapScreen('#screen-start'); $('#start-error').textContent=''; $('#start-form').reset(); $('#playerCPF').value=''; }

  $('#playerCPF').addEventListener('input', e=>{ e.target.value = formatCPF(e.target.value); });
  $('#start-form').addEventListener('submit', e=>{ e.preventDefault(); const name=$('#playerName').value.trim(); const cpf=$('#playerCPF').value.trim(); if(!name){ $('#start-error').textContent='Informe seu nome.'; return;} if(!validateCPF(cpf)){ $('#start-error').textContent='CPF inválido. Verifique e tente novamente.'; return;} localStorage.setItem('spaceGamePlayer', JSON.stringify({name, cpf})); startGame(name, cpf); });
  $('#btn-check').addEventListener('click', checkStage);
  $('#btn-clear').addEventListener('click', clearBlanks);
  $('#btn-restart').addEventListener('click', restart);

  window.addEventListener('DOMContentLoaded', ()=>{ try{ const saved=JSON.parse(localStorage.getItem('spaceGamePlayer')||'null'); if(saved?.name) $('#playerName').value=saved.name; if(saved?.cpf) $('#playerCPF').value=formatCPF(saved.cpf);}catch{} });
})();

// ===== Parallax suave do fundo (respeita prefers-reduced-motion) =====
(function(){
  const root=document.documentElement; const media=window.matchMedia('(prefers-reduced-motion: reduce)'); if(media.matches) return; let raf=0;
  window.addEventListener('pointermove', (e)=>{ const x=(e.clientX/window.innerWidth)-0.5; const y=(e.clientY/window.innerHeight)-0.5; cancelAnimationFrame(raf); raf=requestAnimationFrame(()=>{ root.style.setProperty('--px', x.toFixed(3)); root.style.setProperty('--py', y.toFixed(3)); }); }, {passive:true});
})();
