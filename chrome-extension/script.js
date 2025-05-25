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
			duration: 25 * 60 * 1000 // 25 minutes in milliseconds
		})
	});

	if (!res.ok) {
		console.error('Failed to start timer:', res.statusText);
		return;
	}

	const data = await res.json();
	console.log('Timer started:', data);
}

loadTimer()
