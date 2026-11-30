import { Button, IconButton, Tooltip } from "@mui/material";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";

interface Props {
    value?: 'ASC' | 'DESC';
    onChange: (value: 'ASC' | 'DESC') => void;
}

export default function BotonOrden({ value, onChange }: Props) {

    const alternarOrden = () => {
        onChange(value === 'ASC' ? 'DESC' : 'ASC');
    };

    return (
        <Tooltip title={value === 'ASC' ? "Ascendente" : "Descendente"} sx={{px: 0}}>
            <IconButton onClick={alternarOrden}>
                {value === 'ASC'
                    ? <ArrowUpwardIcon />
                    : <ArrowDownwardIcon />
                }
            </IconButton>
        </Tooltip>
    );
}