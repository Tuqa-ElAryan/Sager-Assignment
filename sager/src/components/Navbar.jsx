import logo from "../assets/logo.png";
export default function Navbar() {
    return (
      <div
        style={{
          width: "100%",
          height: 60,
          backgroundColor: "black",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 16px",
          borderBottom: "1px solid #262626",
        }}
      >
        {/* Left: Logo */}
        <div style={{ display: "flex", alignItems: "center" }}>
        <img src={logo} alt="Logo" style={{ height: 40 }} />
        </div>
  
        {/* Right: Nav Links / Buttons */}
        <div style={{ display: "flex", gap: 5 }}>
         <span style={{color: "white", fontSize: "12px", marginRight: 0, paddingRight: "0px" }}> Hello,</span>
         <span style={{ color: "white" , fontWeight: "bold", fontSize: "12px", marginLeft: 0, paddingLeft: "0px" }}>Mohammed Omer</span>
        </div>
      </div>
    );
  }
  