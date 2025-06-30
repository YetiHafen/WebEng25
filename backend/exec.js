import child_process from "child_process";

const command = process.argv[2];
const args = process.argv.slice(3);

for (let i = 0; i < args.length; i++) {
	let detected = false;
	let found = '';
	for(let j = 0; j < args[i].length; j++) {
		if (args[i][j] === '$') {
			detected = true;
			continue;
		}
		if(detected) {
			found += args[i][j];
		}
	}
	if(process.env[found]) {
		args[i] = args[i].replaceAll(`$${found}`, process.env[found]);
		console.log("Replace:", `$${found}`, 'with', process.env[found]);
	}
}
child_process.spawn(command, args, {stdio: 'inherit'});
