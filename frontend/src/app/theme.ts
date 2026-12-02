import { createTheme } from '@mui/material/styles';

const theme = createTheme({
	cssVariables: { colorSchemeSelector: 'data-tema' },
	colorSchemes: {
		dark: {
			palette: {
				primary: {
					main: '#84C6FF',
					dark: '#63A9E5',
					light: '#BAE0FF',
					contrastText: '#0C2440',
				},
				secondary: {
					main: '#FF9E7C',
					dark: '#F58662',
					light: '#FFC1A9',
					contrastText: '#321408',
				},
				background: {
					default: '#101927',
					paper: '#192637',
				},
				text: {
					primary: '#EAF2FB',
					secondary: '#B0C1D5',
				},
				divider: '#34465D',
			},
		},
	},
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

	components: {
		MuiDialog: {
			styleOverrides: {
				paper: ({ theme: t }) => ({
					borderRadius: 16,
					boxShadow: '0 12px 32px rgba(11, 53, 88, 0.12)',
					[t.breakpoints.down('sm')]: {
						margin: 16,
						width: 'calc(100% - 32px)',
						maxHeight: 'calc(100% - 32px)',
					},
				}),
			},
		},
		MuiDialogTitle: {
			styleOverrides: {
				root: ({ theme: t }) => ({
					fontFamily: 'Poppins, sans-serif',
					fontWeight: 700,
					fontSize: '1.25rem',
					padding: '24px 24px 12px',
					color: 'var(--tutoria-texto, #0B1C30)',
					[t.breakpoints.down('sm')]: {
						padding: '20px 16px 10px',
						fontSize: '1.125rem',
					},
				}),
			},
		},
		MuiDialogContent: {
			styleOverrides: {
				root: ({ theme: t }) => ({
					fontFamily: 'Poppins, sans-serif',
					padding: '12px 24px 20px',
					color: 'var(--tutoria-texto-secundario, #3F4850)',
					'&.MuiDialogContent-dividers': {
						padding: '16px 24px',
						borderColor: 'var(--tutoria-borda, #E2E8F0)',
					},
					[t.breakpoints.down('sm')]: {
						padding: '10px 16px 16px',
						'&.MuiDialogContent-dividers': {
							padding: '12px 16px',
						},
					},
				}),
			},
		},
		MuiDialogContentText: {
			styleOverrides: {
				root: {
					fontFamily: 'Poppins, sans-serif',
					color: 'var(--tutoria-texto-secundario, #555555)',
					fontSize: '0.925rem',
					lineHeight: 1.5,
				},
			},
		},
		MuiDialogActions: {
			styleOverrides: {
				root: ({ theme: t }) => ({
					padding: '12px 24px 24px',
					gap: 10,
					[t.breakpoints.down('sm')]: {
						padding: '10px 16px 20px',
						gap: 8,
						flexWrap: 'wrap',
					},
				}),
			},
		},
	},
});

export default theme;
