// 화면 테마를 먼저 적용해 깜빡임을 막아요 (system / light / dark)
try{ const s = JSON.parse(localStorage.getItem('hangeoreum-v3') || 'null'); const t = s && s.ui && s.ui.theme;
  if(t === 'light' || t === 'dark') document.documentElement.setAttribute('data-ui-theme', t); }catch(e){}
