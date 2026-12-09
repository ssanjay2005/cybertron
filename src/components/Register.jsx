import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { postJSON } from "../api";


export default function Register() {
  const navigate = useNavigate();

  // ---------------- STATE ----------------
  const [teamName, setTeamName] = useState("");
  const [teamUnique, setTeamUnique] = useState(null);
  const [teamMsg, setTeamMsg] = useState("");
  const [checking, setChecking] = useState(false);

  const [member1, setMember1] = useState({
    name: "",
    college: "",
    email: "",
    phone: "",
  });

  const [member2, setMember2] = useState({
    name: "",
    college: "",
    email: "",
    phone: "",
  });

  const [checkAttempt, setCheckAttempt] = useState(0);

  useEffect(() => {
    const name = teamName.trim();
    if (!name) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const data = await postJSON("/check-team-unique", { teamName: name }, controller.signal);
        if (controller.signal.aborted) return;
        if (typeof data.unique !== "boolean") throw new Error("Team availability could not be confirmed.");
        setTeamUnique(data.unique);
        setTeamMsg(data.message);
      } catch (error) {
        if (!controller.signal.aborted) setTeamMsg(error.message);
      } finally {
        if (!controller.signal.aborted) setChecking(false);
      }
    }, 500);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [teamName, checkAttempt]);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (teamUnique !== true || checking) return;
    if (![member1, member2].every((member) => Object.values(member).every((value) => value.trim()))) {
      alert("Please fill all required fields");
      return;
    }

    localStorage.setItem("registrationData", JSON.stringify({
      teamName: teamName.trim(),
      member1,
      member2,
      requestId: crypto.randomUUID().replaceAll("-", ""),
    }));
    navigate("/payment");
  };

  // ---------------- INPUT STYLE ----------------
  const inputClass =
    "w-full p-3 bg-black/70 border border-cyan-400/30 rounded-lg text-white " +
    "placeholder-gray-400 focus:outline-none focus:border-cyan-400 " +
    "focus:shadow-[0_0_15px_rgba(0,255,255,0.6)] transition";

  // ---------------- UI ----------------
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <form
        onSubmit={handleSubmit}
        className="
          max-w-2xl w-full
          bg-black/60 backdrop-blur-xl
          border border-cyan-400/30
          rounded-2xl
          p-10
          shadow-[0_0_40px_rgba(0,255,255,0.4)]
        "
      >
        <h1 className="text-3xl text-cyan-400 font-bold tracking-widest text-center mb-8">
          TEAM REGISTRATION
        </h1>

        {/* TEAM NAME */}
        <div className="mb-6">
          <input
            className={inputClass}
            placeholder="Team Name"
            value={teamName}
            onChange={(e) => {
              const value = e.target.value;
              setTeamName(value);
              setTeamUnique(null);
              setTeamMsg("");
              setChecking(Boolean(value.trim()));
            }}
            maxLength={100}
            required
          />

          {checking && (
            <p className="text-yellow-400 text-xs mt-2">
              Checking availability...
            </p>
          )}

          {!checking && teamUnique === null && teamMsg && (
            <p role="alert" className="text-red-500 text-xs mt-2">
              {teamMsg}{" "}
              <button type="button" className="underline" onClick={() => {
                setChecking(true);
                setTeamMsg("");
                setCheckAttempt((attempt) => attempt + 1);
              }}>Retry</button>
            </p>
          )}

          {teamUnique === false && (
            <p className="text-red-500 text-xs mt-2">
              ❌ {teamMsg}
            </p>
          )}

          {teamUnique === true && (
            <p className="text-green-400 text-xs mt-2">
              ✅ {teamMsg}
            </p>
          )}
        </div>

        {/* MEMBER 1 */}
        <h2 className="text-cyan-400 tracking-widest mb-3">MEMBER 1</h2>
        <div className="grid md:grid-cols-2 gap-4 mb-6">
          <input className={inputClass} placeholder="Name"
            required maxLength={254}
            value={member1.name}
            onChange={(e) => setMember1({ ...member1, name: e.target.value })}
          />
          <input className={inputClass} placeholder="College"
            required maxLength={254}
            value={member1.college}
            onChange={(e) => setMember1({ ...member1, college: e.target.value })}
          />
          <input className={inputClass} placeholder="Email" type="email"
            required maxLength={254}
            value={member1.email}
            onChange={(e) => setMember1({ ...member1, email: e.target.value })}
          />
          <input className={inputClass} placeholder="Phone"
            required maxLength={254}
            value={member1.phone}
            onChange={(e) => setMember1({ ...member1, phone: e.target.value })}
          />
        </div>

        {/* MEMBER 2<span className="text-gray-400 text-sm">(Optional)</span> */}
        <h2 className="text-cyan-400 tracking-widest mb-3">
          MEMBER 2 
        </h2>
        <div className="grid md:grid-cols-2 gap-4 mb-8">
          <input className={inputClass} placeholder="Name"
            required maxLength={254}
            value={member2.name}
            onChange={(e) => setMember2({ ...member2, name: e.target.value })}
          />
          <input className={inputClass} placeholder="College"
            required maxLength={254}
            value={member2.college}
            onChange={(e) => setMember2({ ...member2, college: e.target.value })}
          />
          <input className={inputClass} placeholder="Email" type="email"
            required maxLength={254}
            value={member2.email}
            onChange={(e) => setMember2({ ...member2, email: e.target.value })}
          />
          <input className={inputClass} placeholder="Phone"
            required maxLength={254}
            value={member2.phone}
            onChange={(e) => setMember2({ ...member2, phone: e.target.value })}
          />
        </div>

        {/* SUBMIT */}
        <button
          type="submit"
          disabled={teamUnique !== true || checking}
          className="
            w-full py-3 tracking-widest
            border border-cyan-400
            text-cyan-400
            hover:bg-cyan-400 hover:text-black
            transition-all duration-300
            shadow-[0_0_25px_rgba(0,255,255,0.5)]
            hover:shadow-[0_0_50px_rgba(0,255,255,0.9)]
            disabled:opacity-50 disabled:cursor-not-allowed
          "
        >
          PROCEED TO PAYMENT
        </button>
      </form>
    </div>
  );
}
