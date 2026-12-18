'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const root = document.documentElement;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const preference = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* Browsing without storage still works. */ } }
};
let paused = preference.get('inkiiee-motion') === 'paused' || reducedMotion.matches;
let theme = preference.get('inkiiee-theme') === 'light' ? 'light' : 'dark';
let scene = 'network';
let redraw = () => {};

function applyTheme() {
  root.dataset.theme = theme;
  $('#theme-toggle').setAttribute('aria-label', theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환');
  $('meta[name="theme-color"]').content = theme === 'dark' ? '#101512' : '#f5f7f3';
  redraw();
}
function applyMotion() {
  root.classList.toggle('motion-paused', paused);
  $('#motion-toggle').setAttribute('aria-pressed', String(paused));
  $('#motion-toggle span').textContent = paused ? '움직임 다시 켜기' : '움직임 멈추기';
  redraw();
}
$('#theme-toggle').addEventListener('click', () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  preference.set('inkiiee-theme', theme);
  applyTheme();
});
$('#motion-toggle').addEventListener('click', () => {
  paused = !paused;
  preference.set('inkiiee-motion', paused ? 'paused' : 'running');
  applyMotion();
});
reducedMotion.addEventListener('change', event => {
  if (event.matches) { paused = true; applyMotion(); }
});
applyTheme();
applyMotion();
$('#current-year').textContent = String(new Date().getFullYear());

// Navigation stays ordinary anchor navigation, including without JavaScript.
const menuButton = $('.mobile-menu');
function closeMenu() {
  $('.sidebar').classList.remove('menu-open');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', '메뉴 열기');
}
menuButton.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  $('.sidebar').classList.toggle('menu-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
});
$$('.sidebar a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
document.addEventListener('click', event => { if (!$('.sidebar').contains(event.target)) closeMenu(); });

if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); revealObserver.unobserve(entry.target); }
    });
  }, { threshold: .07 });
  $$('.reveal').forEach(element => revealObserver.observe(element));
  root.classList.add('js-ready');
}
const navLinks = $$('.nav-link');
const sections = $$('.section-anchor');
let scrollQueued = false;
function updateScroll() {
  scrollQueued = false;
  const active = [...sections].reverse().find(section => section.getBoundingClientRect().top <= 210) || sections[0];
  navLinks.forEach(link => {
    const selected = link.hash === '#' + active.id;
    link.classList.toggle('active', selected);
    if (selected) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  const maxScroll = root.scrollHeight - innerHeight;
  $('.reading-progress').style.transform = `scaleX(${maxScroll > 0 ? scrollY / maxScroll : 0})`;
}
window.addEventListener('scroll', () => {
  if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(updateScroll); }
}, { passive: true });
updateScroll();

$$('[data-filter]').forEach(button => button.addEventListener('click', () => {
  const filter = button.dataset.filter;
  $$('[data-filter]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  let count = 0;
  $$('.project-card').forEach(card => {
    const visible = filter === 'all' || card.dataset.category === filter;
    card.hidden = !visible;
    if (visible) { count++; card.classList.add('is-visible'); }
    else { $('video', card)?.pause(); }
  });
  $('#project-count').textContent = `${count} PROJECT${count === 1 ? '' : 'S'}`;
  updateScroll();
}));

const projects = {
  proxy: {
    category: 'NETWORKING / C++20', title: 'Async Proxy',
    summary: '제한된 장치의 자원을 고려한 HTTP/HTTPS 리버스 프록시. standalone Asio 코루틴으로 요청 처리와 upstream 작업을 연결한 개인 포트폴리오 프로젝트입니다.',
    url: 'https://github.com/Inkiiee/async-proxy',
    sections: [
      ['해결하려는 문제', '느린 연결과 대기 요청이 무한히 쌓이면 장치의 메모리와 연결 자원이 먼저 소진됩니다. 세션, 작업 큐, 전송 중인 바이트에 각각 상한을 두는 데 초점을 맞췄습니다.'],
      ['설계 판단', 'Listener, 메시지 경계 검사, 자원 소유권, bounded channel, upstream worker를 나눴습니다. HTTP/1.1 프레이밍을 확인한 뒤 작업을 전달하고 TLS 인증서와 호스트명을 검증합니다.'],
      ['확인 방법과 현재 범위', '저장소에 파서 단위 테스트와 HTTP/TLS 통합 시험 스크립트를 제공합니다. 학습·검토용 프로젝트로, HTTP/2·WebSocket·본문 스트리밍은 지원 범위 밖입니다. 성능 수치를 임의로 제시하지 않습니다.']
    ]
  },
  bpf: {
    category: 'LINUX / eBPF', title: 'libbpf-control-cpp',
    summary: 'libbpf를 감추기보다 자주 반복되는 사용자 공간의 수명 관리와 연결 상태 조정을 C++20 계층으로 구성한 실험 프로젝트입니다.',
    url: 'https://github.com/Inkiiee/libbpf-control-cpp',
    sections: [
      ['해결하려는 문제', '맵을 열었다는 사실과 pin을 소유한다는 사실은 다릅니다. 인터페이스가 다시 생성되면 원하는 정책과 실제 TC 상태도 달라질 수 있습니다.'],
      ['설계 판단', '맵·이벤트 버퍼·프로그램 FD의 수명을 나누고 pin 소유권과 기존 맵 레이아웃을 확인합니다. 정책과 실제 TC 상태를 비교하고, 인터페이스 변화에 맞춰 재조정합니다.'],
      ['구현 범위', '런타임 초기화, 맵과 버퍼 제어, 프로그램 로더, TC 상태 조정, Netlink 기반 인터페이스 감시를 다룹니다. 실험·개발 중인 저장소이며 상세 동작과 시험 조건은 README를 기준으로 확인할 수 있습니다.']
    ]
  },
  robot: {
    category: 'ROBOTICS / ROS 2', title: 'C++ 2D Navigation',
    summary: '센서 입력과 2D SLAM, 전역 경로, 로컬 경로 추종을 이어 보는 개인 실험 프로젝트입니다.',
    url: 'https://github.com/Inkiiee/cpp-2d-navigation-stack',
    sections: [
      ['구성', 'cpp_2d_slam은 LiDAR·odometry·IMU를 입력받아 지도를 만들고, global_planner는 점유 격자와 목표로 A* 경로를 계획합니다. local_controller는 경로 추종과 로컬 장애물 회피를 담당합니다.'],
      ['연결 지점', '지도와 위치, 경로, 속도 명령이 각각 다른 단계에서 생성됩니다. navigation launch로 세 패키지를 함께 실행하고 Qt 화면에서 지도와 주행 정보를 확인합니다.'],
      ['실행과 검증 범위', 'ROS 2 Humble과 Qt 6를 기준으로 빌드·실행 방법을 제공합니다. Gazebo·TurtleBot3에서도 실험했으며, 실로봇에서는 수동 주행 중 생성한 2D 지도를 slam_toolbox 결과와 비교했습니다.']
    ]
  },
  cpu: {
    category: 'ARCHITECTURE / C++17', title: 'AArch64 CPU Simulator',
    summary: '비트 단위 게이트 연산으로 하드웨어 데이터패스의 동작을 C++17로 모델링했습니다. 논리 게이트와 레지스터 상태를 비트별로 평가하므로 호스트의 연산량이 늘어납니다. 모델 위에서 AArch64 기계어를 실행하고 명령어별 사이클과 레지스터 상태를 확인할 수 있습니다.',
    url: 'https://github.com/Inkiiee/learning_computer/blob/main/docs/README.md',
    sections: [
      ['게이트에서 데이터패스까지', 'XOR·AND·OR로 만든 1비트 전가산기를 연결해 32·64비트 덧셈의 캐리를 전파합니다. NOR 게이트 기반 래치로 D 플립플롭을 구성해 클록 에지에서 값을 저장하고, 멀티플렉서로 읽을 레지스터와 ALU 결과를 비트마다 선택합니다.'],
      ['여러 사이클에 걸친 연산', '곱셈과 나눗셈은 제어 유닛의 상태 머신이 처리합니다. 명령어가 끝날 때까지 PC를 유지하고, 클록마다 ALU 호출 한 번으로 시프트와 가감산을 진행합니다.'],
      ['실행 검증', '재귀 sum(10)이 스택 프레임을 사용해 X0에 55를 반환합니다. 이 모델에서 32비트 MUL은 97사이클, UDIV는 129사이클이 걸립니다. 내장 자가 테스트와 CLI 회귀 테스트로 명령어와 메모리 경계 동작을 확인합니다.'],
      ['지원 범위', '현재 AArch64 정수 명령어의 일부와 raw 바이너리 실행을 지원합니다. 특권 레벨·MMU와 Linux 부팅은 향후 확장 범위입니다.']
    ]
  }
};
const projectDialog = $('#project-dialog');
let dialogOpener = null;
$$('[data-project]').forEach(button => button.addEventListener('click', () => {
  $$('.project-card video').forEach(video => video.pause());
  const data = projects[button.dataset.project];
  dialogOpener = button;
  $('#dialog-category').textContent = data.category;
  $('#dialog-title').textContent = data.title;
  $('#dialog-summary').textContent = data.summary;
  $('#dialog-repository').href = data.url;
  const sections = $('#dialog-sections');
  sections.replaceChildren(...data.sections.map(([heading, description]) => {
    const section = document.createElement('section');
    const h3 = document.createElement('h3');
    const p = document.createElement('p');
    h3.textContent = heading; p.textContent = description; section.append(h3, p); return section;
  }));
  if (button.dataset.project === 'robot') {
    sections.prepend($('#robot-demo').content.cloneNode(true));
  }
  projectDialog.showModal();
  projectDialog.scrollTop = 0;
  document.body.classList.add('modal-open');
  $('#close-dialog').focus();
}));
$('#close-dialog').addEventListener('click', () => projectDialog.close());
projectDialog.addEventListener('click', event => { if (event.target === projectDialog) {
  const bounds = projectDialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) projectDialog.close();
} });
projectDialog.addEventListener('close', () => {
  $('video', projectDialog)?.pause();
  document.body.classList.remove('modal-open');
  dialogOpener?.focus();
});

const investigation = [
  { scope: 'SCOPE / TLS CONNECTION', lines: [['$ repeated connection close', 'muted'], ['glibc: corrupted double-linked list', 'alert'], ['', ''], ['TLS 세션 설정을 바꿔도 증상 재현', '']], note: '종료 시점의 로그에서 시작했습니다. 힙 이상이 감지된 위치와 실제 원인 위치가 같은지는 아직 알 수 없었습니다.' },
  { scope: 'SCOPE / SOCKET-FREE REPRODUCTION', lines: [['TLS → plain TCP → Asio timer', 'muted'], ['co_await reader(callback)', ''], ['ASan: heap-use-after-free', 'alert'], ['next line: lease.use_count()', '']], note: '소켓을 제거한 코드에서도 수명 이상을 관찰했습니다. 한 빌드의 주소 차이는 관찰값으로 남기고, 원인을 확정하지 않았습니다.' },
  { scope: 'CHANGE / CALLBACK LIFETIME', lines: [['ReserveBytes reserve = [lease](auto n) {', 'good'], ['    return lease->try_reserve(n);', ''], ['};', ''], ['co_await reader(std::move(reserve));', 'good']], note: '값 캡처와 값 매개변수는 유지하고, 콜백 생성과 co_await 호출을 별도 문장으로 나눴습니다.' },
  { scope: 'VERIFY / OBSERVED TEST RESULTS', lines: [['HOST    GCC 11.4  · TLS 256건', 'good'], ['        sanitizer 오류 미관찰', ''], ['DEVICE  GCC 11.2  · 연결 268건', 'good'], ['        PID · 재시작 횟수 유지', '']], note: '원문에 기록한 시험 결과입니다. 모든 환경에 대한 보장은 아니며, 특정 GCC PR과의 동일성이나 수정 버전은 확인하지 못했습니다.' }
];
function showInvestigation(index) {
  const data = investigation[index];
  $('#investigation-scope').textContent = data.scope;
  $('#investigation-note').textContent = data.note;
  $('#investigation-log').replaceChildren(...data.lines.map(([text, tone]) => {
    const line = document.createElement('div'); line.textContent = text || '\u00a0'; line.className = tone ? `log-${tone}` : ''; return line;
  }));
  $$('[data-step]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.step) === index)));
}
$$('[data-step]').forEach(button => button.addEventListener('click', () => showInvestigation(Number(button.dataset.step))));
showInvestigation(0);

// An original, intentionally illustrative visualization; it is not device telemetry.
const canvas = $('#system-canvas');
const ctx = canvas.getContext('2d');
if (ctx) {
  let width = 440, height = 320, time = 0, lastTime = 0, frame = 0, visible = true;
  let pointer = { x: .5, y: .5 };
  let palette;
  function getPalette() { const style = getComputedStyle(root); return Object.fromEntries(['bg', 'panel', 'ink', 'muted', 'subtle', 'line', 'accent', 'coral'].map(key => [key, style.getPropertyValue('--' + key).trim()])); }
  const stars = Array.from({ length: 42 }, (_, i) => ({ x: ((i * 137 + 23) % 419) / 419, y: ((i * 97 + 11) % 307) / 307, r: .45 + (i % 3) * .25 }));
  function line(x1, y1, x2, y2, color, dash = []) { ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.setLineDash(dash); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]); }
  function circle(x, y, radius, color, fill = false) { ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); if (fill) { ctx.fillStyle = color; ctx.fill(); } else { ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.stroke(); } }
  function label(text, x, y, color = palette.subtle, size = 9, align = 'center') { ctx.fillStyle = color; ctx.font = `${size}px "IBM Plex Mono", monospace`; ctx.textAlign = align; ctx.fillText(text, x, y); }
  function rect(x, y, w, h, stroke, fill = palette.panel, radius = 5) { ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  function packet(x1, y1, x2, y2, offset, color = palette.accent, speed = .17) {
    const progress = (time * speed + offset) % 1;
    const x = x1 + (x2 - x1) * progress, y = y1 + (y2 - y1) * progress;
    ctx.save(); ctx.shadowBlur = 10; ctx.shadowColor = color; circle(x, y, 2.2, color, true); ctx.restore();
  }
  function grid() {
    ctx.globalAlpha = .5;
    for (let x = 20; x <= 420; x += 25) for (let y = 30; y <= 300; y += 25) circle(x, y, .55, palette.line, true);
    ctx.globalAlpha = 1;
    stars.forEach((star, i) => {
      const x = star.x * 430 + Math.sin(time * .2 + i) * 2, y = star.y * 315 + Math.cos(time * .14 + i) * 2;
      ctx.globalAlpha = .15 + (Math.sin(time * .7 + i) + 1) * .13; circle(x, y, star.r, palette.accent, true);
    }); ctx.globalAlpha = 1;
  }
  function drawNetwork() {
    const px = (pointer.x - .5) * 7, py = (pointer.y - .5) * 5;
    ctx.save(); ctx.translate(px, py);
    const outer = [[63, 97], [63, 235], [370, 90], [378, 230]];
    outer.forEach(([x, y], i) => {
      const startX = i < 2 ? x + 20 : 282, endX = i < 2 ? 155 : x - 20;
      const startY = i < 2 ? y : 161, endY = i < 2 ? 161 : y;
      line(startX, startY, endX, endY, palette.line, [3, 5]);
      for (let j = 0; j < 3; j++) packet(startX, startY, endX, endY, (j / 3 + i * .17) % 1, i > 1 ? palette.coral : palette.accent);
      rect(x - 20, y - 16, 40, 32, palette.subtle);
      for (let j = 0; j < 3; j++) line(x - 12, y - 7 + j * 7, x + 12, y - 7 + j * 7, palette.line);
      label(['CLIENT', 'SENSOR', 'UPSTREAM', 'DEVICE'][i], x, y + 33);
    });
    for (let i = 0; i < 3; i++) {
      ctx.save(); ctx.translate(220, 160); ctx.scale(1.4, .65); ctx.rotate(Math.PI / 4);
      ctx.globalAlpha = .13 + i * .08; rect(-63 - i * 13, -63 - i * 13, 126 + i * 26, 126 + i * 26, palette.accent, 'transparent', 9); ctx.restore();
    }
    rect(155, 101, 130, 117, palette.accent);
    label('C++ RUNTIME', 220, 123, palette.subtle, 9);
    label('co_await', 220, 160, palette.ink, 20);
    label('ASYNC · BOUNDED', 220, 183, palette.accent, 8);
    for (let i = 0; i < 7; i++) {
      ctx.globalAlpha = .25 + .65 * ((Math.sin(time * 2 - i * .8) + 1) / 2);
      rect(183 + i * 11, 198, 7, 5, palette.accent, palette.accent, 1);
    }
    ctx.globalAlpha = 1;
    label('RESOURCE OWNERSHIP', 220, 269, palette.subtle, 8);
    ctx.restore();
  }
  function drawKernel() {
    label('USERSPACE', 49, 58, palette.subtle, 9, 'left');
    rect(102, 75, 238, 53, palette.subtle);
    label('C++20 CONTROL LAYER', 221, 107, palette.ink, 15);
    line(38, 162, 403, 162, palette.line, [3, 5]);
    label('KERNEL', 49, 186, palette.subtle, 9, 'left');
    [140, 220, 300].forEach((x, i) => {
      line(x, 128, x, 220, palette.line);
      packet(x, 128, x, 220, i * .33);
      rect(x - 33, 221, 66, 41, palette.accent);
      label(['MAP', 'TC', 'NETLINK'][i], x, 246, palette.accent, 11);
    });
    label('POLICY  /  RECONCILIATION  /  LIFETIME', 220, 299, palette.subtle, 8);
  }
  function drawRobotics() {
    const path = [[80, 244], [147, 244], [183, 198], [258, 198], [293, 140], [355, 140], [355, 90]];
    ctx.strokeStyle = palette.subtle; ctx.lineWidth = 2;
    ctx.strokeRect(52, 58, 337, 220); ctx.strokeRect(177, 58, 90, 70); ctx.strokeRect(85, 100, 46, 82);
    for (let i = 0; i < path.length - 1; i++) line(...path[i], ...path[i + 1], palette.coral, [4, 6]);
    const movement = (time * .25) % (path.length - 1);
    const index = Math.floor(movement), progress = movement - index;
    const a = path[index], b = path[index + 1];
    const x = a[0] + (b[0] - a[0]) * progress, y = a[1] + (b[1] - a[1]) * progress;
    circle(x, y, 34, palette.line); circle(x, y, 58, palette.line);
    for (let i = 0; i < 16; i++) { const angle = i * Math.PI / 8 + time * .2; ctx.globalAlpha = .3; line(x, y, x + Math.cos(angle) * 58, y + Math.sin(angle) * 58, palette.coral); }
    ctx.globalAlpha = 1;
    circle(x, y, 9, palette.coral, true); circle(x, y, 14, palette.coral);
    circle(355, 90, 9, palette.accent); circle(355, 90, 3, palette.accent, true);
    label('GOAL', 355, 76, palette.accent, 8);
    label('LIDAR', 95, 306, palette.subtle, 9); label('SLAM', 180, 306, palette.subtle, 9); label('A*', 260, 306, palette.subtle, 9); label('CONTROL', 343, 306, palette.subtle, 9);
  }
  function paint() {
    palette = getPalette();
    ctx.clearRect(0, 0, width, height);
    const scale = Math.min(width / 440, height / 320);
    ctx.save(); ctx.translate((width - 440 * scale) / 2, (height - 320 * scale) / 2); ctx.scale(scale, scale);
    grid();
    if (scene === 'network') drawNetwork();
    else if (scene === 'kernel') drawKernel();
    else drawRobotics();
    ctx.restore();
  }
  function tick(timestamp) {
    if (!paused && visible && !document.hidden) {
      time += Math.min((timestamp - (lastTime || timestamp)) / 1000, .05);
      paint();
    }
    lastTime = timestamp;
    if (!paused && visible && !document.hidden) frame = requestAnimationFrame(tick);
    else frame = 0;
  }
  redraw = () => { paint(); if (!frame && !paused && visible && !document.hidden) { lastTime = 0; frame = requestAnimationFrame(tick); } };
  const resize = () => {
    const bounds = canvas.getBoundingClientRect();
    width = bounds.width; height = bounds.height;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); redraw();
  };
  new ResizeObserver(resize).observe(canvas);
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => { visible = entries[0].isIntersecting; redraw(); }, { rootMargin: '80px' }).observe(canvas);
  document.addEventListener('visibilitychange', redraw);
  canvas.addEventListener('pointermove', event => { const bounds = canvas.getBoundingClientRect(); pointer = { x: (event.clientX - bounds.left) / bounds.width, y: (event.clientY - bounds.top) / bounds.height }; });
  canvas.addEventListener('pointerleave', () => { pointer = { x: .5, y: .5 }; });
  resize();
}

const scenes = {
  network: ['연결을 넘어, 자원의 수명까지.', '클라이언트, 코루틴 런타임, 장치 사이에서 패킷이 흐르는 설명용 네트워크 시각화'],
  kernel: ['정책과 실제 커널 상태를 연결합니다.', 'C++ 사용자 공간과 Linux 커널의 맵, TC, Netlink 연결을 표현한 설명용 시각화'],
  robotics: ['센서의 관측을, 주행의 판단으로.', '격자 지도에서 센서 관측과 계획 경로를 따라 이동하는 로봇의 설명용 시각화']
};
$$('[data-scene]').forEach(button => button.addEventListener('click', () => {
  scene = button.dataset.scene;
  $$('[data-scene]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  $('#scene-label').textContent = scenes[scene][0];
  canvas.setAttribute('aria-label', scenes[scene][1]);
  redraw();
}));
