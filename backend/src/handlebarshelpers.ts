import { HelperOptions } from "handlebars";

export default {
	equals: function (a: any, b: any, options: HelperOptions) {
		if (a === b) {
			return options.fn ? options.fn(this) : arguments[2];
		} else {
			return options.inverse ? options.inverse(this) : arguments[3];
		}
	},
	shouldShowAddNotes: function (options: HelperOptions) {
		if (
			options.data.root.timer &&
			options.data.root.timer.state === "running" &&
			options.data.root.timer.type === "break"
		) {
			return options.fn(this);
		} else {
			return options.inverse(this);
		}
	},
};
