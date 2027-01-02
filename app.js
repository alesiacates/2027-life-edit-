
import { auth, db } from "./firebase.js";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

import {
  doc,
  setDoc,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const main = document.querySelector("main");

const account = document.createElement("div");
account.className = "card";
account.innerHTML = `
  <h2>♡ My Private Account</h2>
  <p id="accountStatus">Sign in to access your planner.</p>
  <input id="email" type="email" placeholder="Email address">
  <input id="password" type="password" placeholder="Password">
  <button class="action" id="signup">Create Account</button>
  <button class="action" id="login">Log In</button>
  <button class="action" id="logout" hidden>Log Out</button>
`;
main.prepend(account);

const status = document.getElementById("accountStatus");

document.getElementById("signup").onclick = async () => {
  try {
    await createUserWithEmailAndPassword(
      auth,
      document.getElementById("email").value,
      document.getElementById("password").value
    );
  } catch (error) {
    status.textContent = error.message;
  }
};

document.getElementById("login").onclick = async () => {
  try {
    await signInWithEmailAndPassword(
      auth,
      document.getElementById("email").value,
      document.getElementById("password").value
    );
  } catch (error) {
    status.textContent = error.message;
  }
};

document.getElementById("logout").onclick = () => signOut(auth);

let saveTimer;
let stopListening;
let restoring = false;
let currentUser = null;



function collectData() {
  const fields = {};

  document.querySelectorAll("main input, main textarea").forEach((element, index) => {
    if (
      element.id === "email" ||
      element.id === "password" ||
      element.id === "goalInput" ||
      element.closest("#bingoBoard")
    ) return;

    const key = element.dataset.saveKey || `field_${index}`;
    element.dataset.saveKey = key;

    fields[key] = element.type === "checkbox"
      ? element.checked
      : element.value;
  });

  const goals = [...document.querySelectorAll("#goalList .goal")].map(item => ({
    text: item.querySelector("span")?.textContent || "",
    done: item.querySelector("input")?.checked || false
  }));

  const bingo = [...document.querySelectorAll("#bingoBoard .bingo-square")].map(item => ({
    text: item.querySelector("textarea")?.value || "",
    done: item.classList.contains("completed")
  }));

  return { fields, goals, bingo };
}


function saveData() {
  if (!currentUser || restoring) return;

  clearTimeout(saveTimer);

  saveTimer = setTimeout(async () => {
    try {
      await setDoc(
        doc(db, "users", currentUser.uid, "planner", "main"),
        collectData()
      );
      status.textContent = "♡ Your planner is saved!";
    } catch (error) {
      status.textContent = "Save error: " + error.message;
    }
  }, 700);
}


function restoreData(data) {
  restoring = true;

  document.querySelectorAll("main input, main textarea").forEach((element, index) => {
    if (element.id === "goalInput" || element.closest("#bingoBoard")) return;

    const key = element.dataset.saveKey || `field_${index}`;
    element.dataset.saveKey = key;

    if (data.fields && key in data.fields) {
      if (element.type === "checkbox") {
        element.checked = data.fields[key];
      } else {
        element.value = data.fields[key];
      }
    }
  });

  const list = document.getElementById("goalList");
  list.innerHTML = "";

  (data.goals || []).forEach(goal => {
    const item = document.createElement("div");
    item.className = "goal";

    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = goal.done;
    check.style.width = "auto";

    const label = document.createElement("span");
    label.textContent = " " + goal.text;

    item.append(check, label);
    list.appendChild(item);
  });

  // Restore bingo board
  const squares = document.querySelectorAll("#bingoBoard .bingo-square");

  squares.forEach((square, index) => {
    const saved = (data.bingo || [])[index];
    const textarea = square.querySelector("textarea");

    if (saved && textarea) {
      textarea.value = saved.text;
    }

    let check = square.querySelector(".bingo-check");

    if (!check) {
      check = document.createElement("input");
      check.type = "checkbox";
      check.className = "bingo-check";
      check.title = "Mark this accomplishment complete";
      square.appendChild(check);
    }

    check.checked = saved ? saved.done : square.classList.contains("free-space");

    square.classList.toggle("completed", check.checked);
  });

  restoring = false;
}

// Mark bingo squares complete
document.addEventListener("change", event => {
  if (event.target.classList.contains("bingo-check")) {
    event.target.closest(".bingo-square")
      .classList.toggle("completed", event.target.checked);
    saveData();
  }
});

document.addEventListener("input", saveData);
document.addEventListener("change", saveData);

const goalList = document.getElementById("goalList");

new MutationObserver(saveData).observe(goalList, {
  childList: true,
  subtree: true
});



onAuthStateChanged(auth, user => {
  currentUser = user;

  if (stopListening) {
    stopListening();
    stopListening = null;
  }

  document.getElementById("signup").hidden = !!user;
  document.getElementById("login").hidden = !!user;
  document.getElementById("logout").hidden = !user;
  document.getElementById("email").hidden = !!user;
  document.getElementById("password").hidden = !!user;

  if (!user) {
    status.textContent = "Sign in to access your planner.";
    return;
  }

  status.textContent = "Loading your planner...";

  const planner = doc(db, "users", user.uid, "planner", "main");

  stopListening = onSnapshot(planner, snapshot => {
    if (snapshot.exists()) {
      restoreData(snapshot.data());
      status.textContent = "♡ Your planner is saved!";
    } else {
      restoreData({
        fields: {},
        goals: [],
        bingo: []
      });
      status.textContent = "♡ Your planner is ready!";
    }
  }, error => {
    status.textContent = "Sync error: " + error.message;
  });
});
// AUTOMATIC 2027 YEARLY PROGRESS

function updateYearProgress() {
  const today = new Date();

  const start = Date.UTC(2027, 0, 1);
  const todayDate = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  const elapsed = Math.floor(
    (todayDate - start) / 86400000
  );

  const daysPassed = Math.min(365, Math.max(0, elapsed));
  const daysRemaining = 365 - daysPassed;
  const percentage = Math.round((daysPassed / 365) * 100);

  document.getElementById("yearPercent").textContent =
    percentage + "%";

  document.getElementById("daysPassed").textContent =
    daysPassed;

  document.getElementById("daysRemaining").textContent =
    daysRemaining;

  document.getElementById("yearProgressBar").style.width =
    percentage + "%";
}

updateYearProgress();
// AUTOMATIC DAILY DATE

function updateTodayDate() {
  const today = new Date();

  const dateOptions = {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  };

  document.getElementById("todayDate").textContent =
    today.toLocaleDateString("en-US", dateOptions);
}

setTimeout(updateTodayDate, 500);
// INTERACTIVE MONTHLY CALENDAR

let calendarDate = new Date();

function renderCalendar() {
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();

  const monthName = calendarDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric"
  });

  document.getElementById("calendarMonth").textContent = monthName;

  const grid = document.getElementById("calendarGrid");
  grid.innerHTML = "";

  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  weekdays.forEach(day => {
    const heading = document.createElement("div");
    heading.className = "calendar-weekday";
    heading.textContent = day;
    grid.appendChild(heading);
  });

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < firstDay; i++) {
    grid.appendChild(document.createElement("div"));
  }

  const today = new Date();

  for (let day = 1; day <= daysInMonth; day++) {
    const cell = document.createElement("div");
    cell.className = "calendar-day";
    cell.textContent = day;

    if (
      day === today.getDate() &&
      month === today.getMonth() &&
      year === today.getFullYear()
    ) {
      cell.classList.add("today");
    }

    grid.appendChild(cell);
  }
}

function changeMonth(amount) {
  calendarDate.setMonth(calendarDate.getMonth() + amount);
  renderCalendar();
}

window.changeMonth = changeMonth;

setTimeout(renderCalendar, 500);

