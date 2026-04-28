import { useNavigate } from "react-router-dom";
import useGeneral from "../hooks/useGeneral";

const GetTicketBtn = () => {
    const navigate = useNavigate();
    const {setIsMenuOpen} = useGeneral();
    return (
        <button className={`h-[41px] w-[167px] bg-black border border-primary border-[2px] text-center`} onClick={() => {
            navigate('/events')
            setIsMenuOpen(false);
        }}>
            <p className="font-bold">get tickets</p>
        </button>
    )
}

export default GetTicketBtn;