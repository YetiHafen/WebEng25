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
let timeElapsed = 0;
let continuedAt = 0;

let calculatedTimeElapsed = 0;
let calculatedTimePaused = 0;

const timerCountdownText = document.getElementById("timer-countdown-text");
const timerRing = document.getElementsByClassName("timer-ring")[0];


function renderTimer() {

	calculateTimings();

	console.log("calculatedTimeElapsed: " + calculatedTimeElapsed, formatTime(calculatedTimeElapsed));
	console.log("calculatedTimePaused:  " + calculatedTimePaused, formatTime(calculatedTimePaused));

	timeLeft = timerDuration - calculatedTimeElapsed;
	
	//timeLeft = timeElapsed

	const totalSeconds = Math.floor(timeLeft / 1000);
	const minutes = Math.floor(totalSeconds / 60);
	const seconds = totalSeconds % 60;

	const percentageElapsed = map(timeLeft, 0, timerDuration, 0, 360);

	updateTimerText(timeLeft);
	updateTimerRing(timeLeft, timerDuration);
	if (timeLeft > 0 && !timerCanceled) {
		requestAnimationFrame(renderTimer);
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
		color = "#ff3636";
	}
	if (timerType === "break") {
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
	timerState = backend_state;
	timerType = backend_timer_type;
    timerDuration = parseInt(backend_planned_duration);
    timerStart = parseInt(backend_timer_start);
	timePaused = parseInt(backend_duration_paused);
    timeElapsed = parseInt(backend_time_elapsed);
	pausedAt = parseInt(backend_paused_at);
	continuedAt = parseInt(backend_continued_at);



	 // Adjust timeElapsed to account for any paused time

	timeLeft = timerDuration - timeElapsed - timePaused;

	console.log("timerState:    " + timerState);
	console.log("timerDuration: " + timerDuration);
	console.log("timerStart:    " + timerStart);
	console.log("timePaused:    " + timePaused);
	console.log("timeElapsed:   " + timeElapsed);
	console.log("timeLeft:      " + timeLeft);
	console.log("paused_at:	    " + pausedAt);
	console.log("timerType:     " + timerType);



	calculateTimings();

	console.log("calculatedTimeElapsed: " + calculatedTimeElapsed, formatTime(calculatedTimeElapsed));
	console.log("calculatedTimePaused:  " + calculatedTimePaused, formatTime(calculatedTimePaused));

    //updateTimerText(timeLeft);
    //updateTimerRing(timeLeft, timerDuration);

	if (timerState === "running") {
		
	}

	requestAnimationFrame(renderTimer);
}

function calculateTimings() {
	const now = Date.now();

	if (timerState === "running") {
		calculatedTimePaused = timePaused;
		calculatedTimeElapsed = timeElapsed + (now - continuedAt);
	}
	else if (timerState === "paused") {
		calculatedTimePaused = timePaused + (now - pausedAt);
		calculatedTimeElapsed = timeElapsed;
	}

	document.getElementById("tinfo-paused").innerHTML = "paused: " + formatTime(calculatedTimePaused);
	document.getElementById("tinfo-elapsed").innerHTML = "elapsed: " + formatTime(calculatedTimeElapsed);
}


function formatTime(milliseconds) {
	const totalSeconds = Math.floor(milliseconds / 1000);
	const minutes = Math.floor(totalSeconds / 60);
	const seconds = totalSeconds % 60;
	return `${minutes}:${seconds < 10 ? '0' + seconds : seconds}`;
}
