const BASE_URL = "http://localhost:3000"


async function loadTimer() {
	const res = await fetch(`${BASE_URL}/api/timer/current`);

	if (!res.ok) {
		console.error('Failed to load timer:', res.statusText);
		return;
	}

	if (res.status === 204) {
		console.log('No active timer');
		document.getElementById('timer-info-text').textContent = 'Inactive';
		return;
	}

	const data = await res.json();
	console.log('Current timer data:', data);

	if (data.type === 'work') {
		document.getElementById('timer-info-text').textContent = 'Work Timer';
	} else if (data.type === 'break') {
		document.getElementById('timer-info-text').textContent = 'Break Timer';
	}


}

async function startTimer() {
	const res = await fetch(`${BASE_URL}/api/timer/start`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json'
		},
		body: JSON.stringify({
			duration: 10 * 1000
		})
	});

	if (!res.ok) {
		console.error('Failed to start timer:', res.statusText);
		return;
	}

	const data = await res.json();
	console.log('Timer started:', data);
}

async function stopTimer() {
	const res = await fetch(`${BASE_URL}/api/timer/stop`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json'
		}
	});

	if (!res.ok) {
		console.error('Failed to stop timer:', res.statusText);
		return;
	}

	const data = await res.json();
	console.log('Timer stopped:', data);
}

async function pauseTimer() {
	const res = await fetch(`${BASE_URL}/api/timer/pause`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json'
		}
	});

	if (!res.ok) {
		console.error('Failed to pause timer:', res.statusText);
		return;
	}

	const data = await res.json();
	console.log('Timer paused:', data);
}

async function continueTimer() {
	const res = await fetch(`${BASE_URL}/api/timer/continue`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json'
		}
	});

	if (!res.ok) {
		console.error('Failed to continue timer:', res.statusText);
		return;
	}

	const data = await res.json();
	console.log('Timer continued:', data);
}

async function pollTimerStatus() {
	const res = await fetch(`${BASE_URL}/api/timer/current`);
	const timerStatus = document.getElementById('timer-status');

	if (!res.ok) {
		console.error('Failed to poll timer status:', res.statusText);
		return;
	}

	if (res.status === 204) {
		console.log('No active timer');
		timerStatus.textContent = 'No active timer';
		return;
	}



	const data = await res.json();
	timerStatus.textContent = JSON.stringify(data, null, 2);
}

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
		requestAnimationFrame(renderTimer);
	} else {
		//timerCountdownText.innerHTML = "00:00";
		resetTimer();
		timerState = "done";
	}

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

loadTimer()

setInterval(() => {
	pollTimerStatus();
}, 500);
