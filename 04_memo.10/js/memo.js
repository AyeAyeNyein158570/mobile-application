"use strict";

// =========================================
// 効果音設定（Sound Effects Config）
// ※ memo.html と同じ階層に sound/ がある場合は "sound/..."
// ※ js/ フォルダ内にある場合は "../sound/..." に変更してください
// =========================================
const SOUND_CONFIG = {
  enabled: true, // false にすると効果音をミュート可能
  volume: 0.5, // 0.0 〜 1.0
  files: {
    error: "sound/error.mp3",
    question: "sound/question.mp3",
    success: "sound/access.mp3",
  },
};

const swalSounds = {};

function initSwalSounds() {
  Object.entries(SOUND_CONFIG.files).forEach(([type, src]) => {
    const audio = new Audio(src);
    audio.preload = "auto";
    audio.volume = SOUND_CONFIG.volume;
    swalSounds[type] = audio;
  });
}

function playSwalSound(type) {
  if (!SOUND_CONFIG.enabled) return;

  const audio = swalSounds[type];
  if (!audio) return;

  // 他の効果音が再生中なら停止して頭出し
  Object.entries(swalSounds).forEach(([key, player]) => {
    if (key !== type && player) {
      player.pause();
      player.currentTime = 0;
    }
  });

  audio.currentTime = 0;
  const playPromise = audio.play();
  if (playPromise && typeof playPromise.catch === "function") {
    playPromise.catch((err) => {
      console.warn(`効果音の再生に失敗しました (${type}):`, err);
    });
  }
}

// SweetAlert2 呼び出しヘルパー（音・背景クラス・アイコンを統一）
function showAlert({
  title = "Memo app",
  html,
  type,
  showCancelButton = false,
  allowOutsideClick = false,
}) {
  const classMap = {
    error: "swal-error",
    question: "swal-question",
    success: "swal-success",
  };
  playSwalSound(type);

  return Swal.fire({
    title,
    html,
    type,
    showCancelButton,
    allowOutsideClick,
    customClass: {
      popup: classMap[type] || "",
    },
  });
}

window.addEventListener(
  "DOMContentLoaded",
  function () {
    initSwalSounds();

    if (typeof localStorage === "undefined") {
      window.alert("このブラウザはLocal Storage機能が実装されていません");
      return;
    }

    viewStorage();
    saveLocalStorage();
    delLocalStorage();
    allClearLocalStorage();
    selectTable();
  },
  false
);

// 2. localStorageへの保存
function saveLocalStorage() {
  const save = document.getElementById("save");

  save.addEventListener(
    "click",
    function (e) {
      e.preventDefault();

      const key = document.getElementById("textKey").value.trim();
      const value = document.getElementById("textMemo").value.trim();

      if (key === "" || value === "") {
        showAlert({
          html: "Key, Memoはいずれも必須です。",
          type: "error",
        });
        return;
      }

      const confirmMsg = `LocalStorageに\n「${key} ${value}」\nを保存（save）しますか？`;

      showAlert({
        html: confirmMsg,
        type: "question",
        showCancelButton: true,
      }).then(function (result) {
        if (result.value === true) {
          localStorage.setItem(key, value);
          viewStorage();

          showAlert({
            html: `LocalStorageに${key} ${value}を保存（ほぞん）しました。`,
            type: "success",
          });

          document.getElementById("textKey").value = "";
          document.getElementById("textMemo").value = "";
        }
      });
    },
    false
  );
}

// 3. localStorageから選択されている行を削除（＋ごみ箱アイコン削除）
function delLocalStorage() {
  const del = document.getElementById("del");
  const table1 = document.getElementById("table1");

  del.addEventListener(
    "click",
    function (e) {
      e.preventDefault();

      const chkbox1 = document.getElementsByName("chkbox1");
      const w_cnt = selectCheckBox("del");

      if (w_cnt >= 1) {
        showAlert({
          html: `LocalStorageから選択されている${w_cnt}件を削除(delete)しますか？`,
          type: "question",
          showCancelButton: true,
        }).then(function (result) {
          if (result.value === true) {
            for (let i = 0; i < chkbox1.length; i++) {
              if (chkbox1[i].checked) {
                localStorage.removeItem(
                  table1.rows[i + 1].cells[1].firstChild.data
                );
              }
            }

            viewStorage();

            showAlert({
              html: `LocalStorageから${w_cnt}件を削除(delete)しました。`,
              type: "success",
            });

            document.getElementById("textKey").value = "";
            document.getElementById("textMemo").value = "";
          }
        });
      }
    },
    false
  );

  // Event Delegationによるごみ箱アイコン削除
  table1.addEventListener(
    "click",
    function (e) {
      if (e.target.classList.contains("trash") === true) {
        const tr = e.target.closest("tr");
        const key = tr.cells[1].textContent;
        const value = tr.cells[2].textContent;

        showAlert({
          html: `LocalStorageから\n「${key} ${value}」\nを削除しますか？`,
          type: "question",
          showCancelButton: true,
        }).then(function (result) {
          if (result.value === true) {
            localStorage.removeItem(key);
            viewStorage();

            showAlert({
              html: `LocalStorageから${key} ${value}を削除(delete)しました！`,
              type: "success",
            });

            document.getElementById("textKey").value = "";
            document.getElementById("textMemo").value = "";
          }
        });
      }
    },
    false
  );
}

// 4. localStorageから全て削除
function allClearLocalStorage() {
  const allClear = document.getElementById("allClear");

  allClear.addEventListener(
    "click",
    function (e) {
      e.preventDefault();

      showAlert({
        html: "LocalStorageのデータを全て削除 (all clear) します。\nよろしいですか？",
        type: "question",
        showCancelButton: true,
      }).then(function (result) {
        if (result.value === true) {
          localStorage.clear();
          viewStorage();

          showAlert({
            html: "LocalStorageのデータをすべて削除(all clear)しました。",
            type: "success",
          });

          document.getElementById("textKey").value = "";
          document.getElementById("textMemo").value = "";
        }
      });
    },
    false
  );
}

// 5. データ選択
function selectTable() {
  const select = document.getElementById("select");

  select.addEventListener(
    "click",
    function (e) {
      e.preventDefault();
      selectCheckBox("select");
    },
    false
  );
}

// テーブルからデータ選択
function selectCheckBox(mode) {
  let w_cnt = 0;
  const chkbox1 = document.getElementsByName("chkbox1");
  const table1 = document.getElementById("table1");
  let w_textKey = "";
  let w_textMemo = "";

  for (let i = 0; i < chkbox1.length; i++) {
    if (chkbox1[i].checked) {
      if (w_cnt === 0) {
        w_textKey = table1.rows[i + 1].cells[1].textContent;
        w_textMemo = table1.rows[i + 1].cells[2].textContent;
      }
      w_cnt++;
    }
  }

  document.getElementById("textKey").value = w_textKey;
  document.getElementById("textMemo").value = w_textMemo;

  if (mode === "select") {
    if (w_cnt === 1) {
      return w_cnt;
    }

    showAlert({
      html: "1つ選択(select)してください。",
      type: "error",
    });
    return 0;
  }

  if (mode === "del") {
    if (w_cnt >= 1) {
      return w_cnt;
    }

    showAlert({
      html: "1つ以上選択(select)してください。",
      type: "error",
    });
    return 0;
  }

  return 0;
}

// localStorageからのデータの取得とテーブルへ表示
function viewStorage() {
  const list = document.getElementById("list");

  while (list.rows[0]) {
    list.deleteRow(0);
  }

  for (let i = 0; i < localStorage.length; i++) {
    const w_key = localStorage.key(i);
    const tr = document.createElement("tr");
    const td1 = document.createElement("td");
    const td2 = document.createElement("td");
    const td3 = document.createElement("td");
    const td4 = document.createElement("td");

    list.appendChild(tr);
    tr.appendChild(td1);
    tr.appendChild(td2);
    tr.appendChild(td3);
    tr.appendChild(td4);

    td1.innerHTML = "<input name='chkbox1' type='checkbox'>";
    td2.textContent = w_key;
    td3.textContent = localStorage.getItem(w_key);
    td4.innerHTML =
      "<img src='../img/trash_icon.png' class='trash' alt='削除'>";
  }

  $("#table1").tablesorter({
    sortList: [[1, 0]],
  });

  $("#table1").trigger("update");
}
