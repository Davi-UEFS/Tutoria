import Page from './pages/page';
import TutorCreatePage from './pages/TutorCreatePage';
import TutorListPage from './pages/TutorListPage';
import TutorEditPage from './pages/TutorEditPage';
import LayoutComponent from './components/LayoutComponent.tsx';

import { Routes, Route } from "react-router-dom";

export default function App() {
	return(
		<Routes>
			<Route path={"/"} element={<Page />} />

			<Route element={<LayoutComponent />}>
				<Route path={"/admin/tutores"} element={<TutorListPage />} />
				<Route path={"/admin/tutores/novo"} element={<TutorCreatePage />} />
				<Route path={"/admin/tutores/:id/editar"} element={<TutorEditPage />} />
			</Route>
		</Routes>
	);
}
