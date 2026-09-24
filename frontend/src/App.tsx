import Page from './pages/page';
//import LoginPage from './pages/loginPage';
import { Routes, Route} from "react-router-dom";


export default function App() {
	return(
		<Routes>
			<Route path={"/"} element={<Page />} />
			{/* <Route path={"/login"} element={<LoginPage />} /> */}
		</Routes>
	);
}
