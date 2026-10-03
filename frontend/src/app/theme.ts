import { createTheme } from '@mui/material/styles';

const theme = createTheme({
	palette: {
		primary: {
			main: '#056AB5',
			dark: '#04538E',
			light: '#1688D0',
			contrastText: '#FFFFFF',
		},

		secondary: {
			main: '#FC5020',
			dark: '#D93D13',
			light: '#FF7045',
			contrastText: '#FFFFFF',
		},

		warning: {
			main: '#FCC148',
		},

		background: {
			default: '#FFFFFF',
		},

		text: {
			primary: '#056AB5',
			secondary: '#555555',
		},
	},

	typography: {
		fontFamily: 'Poppins, sans-serif',

		h1: {
			fontWeight: 800,
		},

		h2: {
			fontWeight: 800,
		},

		h3: {
			fontWeight: 700,
		},

		button: {
			fontWeight: 600,
			textTransform: 'none',
		},
	},

	shape: {
		borderRadius: 12,
	},
});

export default theme;