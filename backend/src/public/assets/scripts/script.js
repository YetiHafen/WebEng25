let timerDuration = 25 * 60 * 1000;
let timerType = "work";
let timerState = "done";
let timerCanceled = false;
const settingsPopup = document.getElementsByClassName("settings-popup-container")[0];

document.getElementById("settings").addEventListener("click", function () {
	settingsPopup.classList.toggle("active");
});

settingsPopup.addEventListener("click", function (event) {
	if (event.target === this) {
		this.classList.remove("active");
	}
});

document.getElementById("timer-start-stop").addEventListener("click", function () {
	if (timerState === "done") {
		startTimer();	
	} else if (timerState === "running") {
		pauseTimer();
	} else if (timerState === "paused") {
		continueTimer();
	}
});

document.getElementById("timer-cancel").addEventListener("click", function () {
	stopTimer();
});

document.getElementById("settings-save").addEventListener("click", function () {
	saveSettings();
});

function saveSettings() {
	const learnMinutes = document.getElementById("time-input-learn-minutes").value;
	const learnSeconds = document.getElementById("time-input-learn-seconds").value;

	timerDuration = (parseInt(learnMinutes) * 60 + parseInt(learnSeconds)) * 1000;
	updateTimerText(timerDuration);
	settingsPopup.classList.toggle("active");
}

let timeLeft = 0;
let timerStart = 0;
let timerEnd = 0;
let pauseDuration = 0;

let timePaused = 0;

function startTimer() {
	if (timeLeft > 0) {
		alert("Timer is already running");
		return;
	}

	timerState = "running";

	timerStart = new Date();
	timerEnd = new Date(timerStart.getTime() + timerDuration);

	requestAnimationFrame(renderTimer);

	fetch("/api/timer/start", {
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		},
		body: JSON.stringify({
			duration: timerDuration
		})
	})
}

const timerCountdownText = document.getElementById("timer-countdown-text");
const timerRing = document.getElementsByClassName("timer-ring")[0];


function renderTimer() {

	if (timerState === "paused") {

	}

	timeLeft = timerEnd - new Date() + pauseDuration;
	const totalSeconds = Math.floor(timeLeft / 1000);
	const minutes = Math.floor(totalSeconds / 60);
	const seconds = totalSeconds % 60;

	const percentageElapsed = map(timeLeft, 0, timerDuration, 0, 360);

	updateTimerText(timeLeft);
	updateTimerRing(timeLeft, timerDuration);
	if (timeLeft > 0 && !timerCanceled) {
		if (timerState === "running") requestAnimationFrame(renderTimer);
	} else {
		//timerCountdownText.innerHTML = "00:00";
		resetTimer();
		timerState = "done";
	}

}

function resetTimer() {
	timeLeft = 0;
	timerStart = 0;
	timerEnd = 0;
	timerCanceled = false;
	updateTimerRing(timerDuration, timerDuration);
	updateTimerText(timerDuration);

	timerRing.style.background = `conic-gradient(#232323 0deg 360deg,#232323 0deg 360deg)`
}

function stopTimer() {
	fetch("/api/timer/stop", {
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		}
	}).then(response => {
		if (response.ok) {
			console.log("Timer stopped successfully");
			resetTimer();
			timerState = "done";
		} else {
			console.error("Failed to stop timer");
		}
	});
}

function pauseTimer() {
	fetch("/api/timer/pause", {
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		}
	}).then(response => {
		if (response.ok) {
			console.log("Timer paused successfully");
			timerState = "paused";
			timePaused = new Date();
		} else {
			console.error("Failed to pause timer");
		}
	});
}

function continueTimer() {
	fetch("/api/timer/continue", {
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		}
	}).then(response => {
		if (response.ok) {
			console.log("Timer continued successfully");
			timerState = "running";
			//timerEnd = new Date(timerStart.getTime() + timeLeft);
			requestAnimationFrame(renderTimer);
		} else {
			console.error("Failed to continue timer");
		}
	});
}

function updateTimerText(time) {
	const totalSeconds = Math.floor(time / 1000);
	const minutes = Math.floor(totalSeconds / 60);
	const seconds = totalSeconds % 60;

	timerCountdownText.innerHTML = `${minutes}:${seconds < 10 ? '0' + seconds : seconds}`;
}

function updateTimerRing(time, duration) {
	const percentageElapsed = map(time, 0, duration, 0, 360);

	let color = "#0084FF";
	if (timerState === "paused") {
		color = "#FF9800";
	}

	const deg = percentageElapsed;
	timerRing.style.background = `conic-gradient(${color} 0deg ${deg}deg,#232323 ${deg}deg 360deg)`
}

function map(value, in_min, in_max, out_min, out_max) {
	return (value - in_min) * (out_max - out_min) / (in_max - in_min) + out_min;
}

resetTimer();

console.log("backend_active: " + backend_active);
if (backend_active === "true") {
	
	timerDuration = parseInt(backend_planned_duration);
	timerState = backend_state;
	timerStart = backend_timer_start;
	timerEnd = parseInt(timerStart) + parseInt(backend_planned_duration);
	timeLeft = timerEnd - new Date();
	
	console.log("timePaused: " + timePaused);

	console.log("timer end: " + new Date(Date.UTC(timerEnd)));
	console.log("time left: " + timeLeft);

	console.log("Timer is running");
	console.log("Timer start: " + timerStart);

	requestAnimationFrame(renderTimer);
	updateTimerText(timeLeft);
	updateTimerRing(timeLeft, timerDuration);
}
