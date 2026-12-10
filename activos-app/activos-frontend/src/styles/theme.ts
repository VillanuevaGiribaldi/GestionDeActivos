import { Margin, MarginOutlined } from "@mui/icons-material";
import { createTheme } from "@mui/material/styles";

const theme = createTheme({
    components: {
        MuiTable: {
            defaultProps: {
                stickyHeader: true,
                size: "small",
            },
        },
        
        MuiTableRow: {
            styleOverrides: {
                root: {
                    "&:nth-of-type(odd)": {
                        backgroundColor: "#F5F7FA",
                    },
                    "&:nth-of-type(even)": {
                        backgroundColor: "#FFFFFF",
                    },
                    "&:hover": {
                        outline: "2px solid #0D47A1",
                        outlineOffset: "-2px",
                    },
                },
            },
        },
        MuiTextField: {
            styleOverrides: {
                root: {
                    marginTop: 8, // equivalente a mt: 1
                    "&.barra-busqueda": {
                        marginTop: 0
                    },
                     "&.sin-margen": {
                        marginTop: 0
                    }
                },
            },
        },
        MuiButton: {
            styleOverrides: {
                root: {
                    "&.header-button": {
                        marginLeft: 5,
                        marginTop: 5,
                    }
                },
            }
        },
    },
});

export default theme;