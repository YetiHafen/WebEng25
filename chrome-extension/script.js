const BASE_URL = "http://localhost:3000"


async function loadTimer() {
	const res = await fetch(`${BASE_URL}/api/timer/current`);

	if (!res.ok) {
		console.error('Failed to load timer:', res.statusText);
		return;
	}

	const data = await res.json();
	console.log('Current timer data:', data);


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

loadTimer()

setInterval(() => {
	pollTimerStatus();
}, 500);
