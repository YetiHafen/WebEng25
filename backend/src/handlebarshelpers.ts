import { HelperOptions } from "handlebars";

export default {
    equals: function (a: any, b: any, options: HelperOptions) {
		if (a === b) {
			return options.fn(this);
		} else {
			return options.inverse(this);
		}
	},
	shouldShowAddNotes: function(options: HelperOptions) {
		console.log(options.data)
		if (options.data.root.timer && options.data.root.timer.state === 'running' && options.data.root.timer.type === 'break') {
			return options.fn(this);
		} else {
			return options.inverse(this);
		}
	}
};
