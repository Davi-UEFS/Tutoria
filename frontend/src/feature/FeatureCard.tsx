import { Box, Card, Typography } from '@mui/material';
import type { ReactNode } from 'react';

interface FeatureCardProps {
	icon: ReactNode;
	title: string;
	description: string;
	color?: 'primary' | 'secondary';
}

export default function FeatureCard({
	icon,
	title,
	description,
	color = 'primary',
}: FeatureCardProps) {
	return (
		<Card
			sx={{
				display: 'flex',
				alignItems: 'center',
				gap: 1.5,
				padding: 1.5,
				borderRadius: 3,
				boxShadow: '0 3px 10px rgba(0,0,0,0.08)',
			}}
		>
			<Box
				sx={{
					width: 48,
					height: 48,
					minWidth: 48,
					borderRadius: '50%',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					backgroundColor: `${color}.main`,
					color: '#fff',
				}}
			>
				{icon}
			</Box>

			<Box>
				<Typography
					sx={{
						fontWeight: 700,
						color: `${color}.main`,
						fontSize: '0.85rem',
					}}
				>
					{title}
				</Typography>

				<Typography
					variant="body2"
					color="text.secondary"
				>
					{description}
				</Typography>
			</Box>
		</Card>
	);
}