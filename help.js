// 게임설명 버튼(❓) + 팝업 — 각 페이지에서 window.HELP 정의 후 로드
// HELP 형식: { title: "게임 이름", lines: ["설명1", "설명2", ...] }
"use strict";
(function () {
  if (!window.HELP) return;

  const css = document.createElement("style");
  css.textContent = `
    #helpOverlay {
      position: fixed; inset: 0; z-index: 90;
      background: rgba(15,15,15,0.8);
      display: none; align-items: center; justify-content: center;
      padding: 20px;
    }
    #helpOverlay.show { display: flex; }
    #helpBox {
      background: #2b2b2b; border-radius: 16px;
      max-width: 420px; width: 100%; max-height: 76vh;
      overflow-y: auto; padding: 20px 18px;
    }
    #helpBox h2 { font-size: 19px; padding-bottom: 12px; }
    #helpBox li {
      list-style: none; font-size: 14.5px; line-height: 1.55;
      color: #d5d5d5; padding: 5px 0 5px 2px;
    }
    #helpBox .close {
      width: 100%; margin-top: 14px; border: none;
      border-radius: 10px; background: #4a9eff; color: #10233a;
      font-family: inherit; font-size: 15px; font-weight: 700;
      padding: 11px 0;
    }
  `;
  document.head.appendChild(css);

  function build() {
    const header = document.querySelector("header");
    if (!header) return;

    const overlay = document.createElement("div");
    overlay.id = "helpOverlay";
    const lines = window.HELP.lines.map(l => `<li>${l}</li>`).join("");
    overlay.innerHTML =
      `<div id="helpBox"><h2>❓ ${window.HELP.title}</h2>` +
      `<ul>${lines}</ul>` +
      `<button class="close">알겠어요!</button></div>`;
    document.body.appendChild(overlay);

    const hide = () => overlay.classList.remove("show");
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) hide();
    });
    overlay.querySelector(".close").addEventListener("click", hide);

    const btn = document.createElement("button");
    btn.textContent = "❓";
    btn.id = "helpBtn";
    btn.style.cssText =
      "border:none;border-radius:8px;background:#3a3a3a;color:#e0e0e0;" +
      "font-size:16px;padding:7px 10px;";
    btn.addEventListener("click", () => overlay.classList.add("show"));
    // 소리 버튼들보다 앞(왼쪽)에 배치
    const firstBtn = header.querySelector("button");
    header.insertBefore(btn, firstBtn || null);
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", build);
  else build();
})();
