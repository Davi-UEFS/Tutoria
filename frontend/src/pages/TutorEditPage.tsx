import {Typography} from "@mui/material";
import {useParams} from "react-router-dom";

export default function TutorEditPage(){
    const { id } = useParams();
    return(
        <Typography variant={"h4"} component={"h1"} >
        Editando o Tutor ID: {id}
    </Typography>
    );
}