import { useState } from 'react'

function App() {
  const [currentView, setCurrentView] = useState("hr");

  // --- HR DASHBOARD STATE ---
  const [hrStatus, setHrStatus] = useState("Waiting for data...")
  const [quizResults, setQuizResults] = useState([]);
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [isTableVisible, setIsTableVisible] = useState(false); // NEW: Tracks if table is open or closed

  // --- EMPLOYEE CHAT & QUIZ STATE ---
  const [chatInput, setChatInput] = useState("")
  const [messages, setMessages] = useState([{ role: "ai", text: "Hello! I am your Socratic AI Tutor. What would you like to learn?" }])
  const [isQuizMode, setIsQuizMode] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  const currentQuiz = {
    question: "According to the safety protocol, who must be notified first during a spill?",
    options: ["The CEO", "The Shift Supervisor", "The Janitor", "Local Authorities"]
  };

  // ==========================================
  // PHASE 1 LOGIC: UPLOADS & YOUTUBE
  // ==========================================
  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setHrStatus(`Boxing up ${file.name}...`);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("http://127.0.0.1:8000/upload", {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        setHrStatus(`✅ Success! ${file.name} was safely delivered.`);
      } else {
        setHrStatus("❌ The door was locked (Server Error).");
      }
    } catch (error) {
      setHrStatus("❌ Network Error. Is the backend running?");
    }
  }

  const handleYoutubeSubmit = async () => {
    if (!youtubeUrl) return;
    setHrStatus(`Sending YouTube link...`);
    try {
      const response = await fetch("http://127.0.0.1:8000/youtube", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: youtubeUrl })
      });
      if (response.ok) {
        setHrStatus(`✅ Success! YouTube link sent.`);
        setYoutubeUrl("");
      } else {
        setHrStatus("❌ Server Error.");
      }
    } catch (error) {
      setHrStatus("❌ Network Error.");
    }
  }

  // ==========================================
  // PHASE 3 LOGIC: TOGGLE REPORTS
  // ==========================================
  const toggleProgressReport = async () => {
    // If the table is already visible, just close it!
    if (isTableVisible) {
      setIsTableVisible(false);
      setHrStatus("Table hidden.");
      return;
    }

    // Otherwise, fetch the data and open it!
    setHrStatus("Fetching records from database...");
    try {
      const response = await fetch("http://127.0.0.1:8000/quiz-results");
      const result = await response.json();
      setQuizResults(result.data);
      setIsTableVisible(true); // Open the table
      setHrStatus("✅ Records loaded successfully.");
    } catch (error) {
      setHrStatus("❌ Failed to connect to database.");
    }
  }

  // ==========================================
  // PHASE 2 LOGIC: CHAT & QUIZ
  // ==========================================
  const handleSendMessage = async () => {
    if (!chatInput) return;
    const userText = chatInput;
    setMessages((prev) => [...prev, { role: "user", text: userText }]);
    setChatInput("");
    setIsTyping(true);

    try {
      const response = await fetch("http://127.0.0.1:8000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user: "Employee", text: userText })
      });
      const data = await response.json();
      
      if (data.status === "queued") {
        setMessages((prev) => [...prev, { role: "system", text: `⚠️ ${data.message}` }]);
      } else {
        setMessages((prev) => [...prev, { role: "ai", text: `🧠 ${data.message}` }]);
      }
    } catch (error) {
      setMessages((prev) => [...prev, { role: "system", text: "❌ Connection to server lost." }]);
    } finally {
      setIsTyping(false);
    }
  }

  const handleQuizAnswer = async (selectedOption) => {
    const isCorrect = selectedOption === "The Shift Supervisor";
    const finalScore = isCorrect ? 100 : 0;
    alert(`Grading your answer... You scored ${finalScore}%! Sending to HR...`);

    try {
      await fetch("http://127.0.0.1:8000/quiz-result", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employee_name: "Test Employee", score: finalScore, passed: isCorrect })
      });
    } catch (error) {
      console.error("Failed to connect to database.", error);
    }
    setIsQuizMode(false);
  }

  // ==========================================
  // RENDER THE UI
  // ==========================================
  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', maxWidth: '800px', margin: '0 auto', color: '#fff' }}>
      
      {/* NAVIGATION BAR */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '30px', paddingBottom: '10px', borderBottom: '2px solid #555' }}>
        <h2>Universal Socratic AI Tutor</h2>
        <div>
          <button onClick={() => setCurrentView("hr")} style={{ marginRight: '10px', padding: '10px', backgroundColor: currentView === 'hr' ? '#007bff' : '#333', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>HR Admin</button>
          <button onClick={() => setCurrentView("employee")} style={{ padding: '10px', backgroundColor: currentView === 'employee' ? '#007bff' : '#333', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Employee</button>
        </div>
      </div>

      {/* VIEW 1: HR DASHBOARD */}
      {currentView === "hr" && (
        <div style={{ textAlign: 'center' }}>
          <h3>HR Admin Dashboard</h3>
          <p>Manage training data and view employee progress.</p>
          
          <div style={{ display: 'flex', gap: '20px', justifyContent: 'center', marginBottom: '30px' }}>
            {/* FIXED: Changed from 'dashed' to 'solid' to match the YouTube box */}
            <div style={{ flex: 1, padding: '20px', border: '2px solid #555', borderRadius: '10px', backgroundColor: '#222' }}>
              <h4>Upload Training File</h4>
              <input type="file" onChange={handleFileUpload} style={{ color: 'white', marginTop: '10px' }} />
            </div>

            <div style={{ flex: 1, padding: '20px', border: '2px solid #555', borderRadius: '10px', backgroundColor: '#222' }}>
              <h4>Submit YouTube Link</h4>
              <input 
                type="text" 
                value={youtubeUrl} 
                onChange={(e) => setYoutubeUrl(e.target.value)} 
                placeholder="Paste URL..." 
                style={{ width: '70%', padding: '8px', marginRight: '5px', borderRadius: '4px', border: 'none' }}
              />
              <button onClick={handleYoutubeSubmit} style={{ padding: '8px 15px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Send</button>
            </div>
          </div>

          <div style={{ margin: '30px auto', padding: '20px', border: '2px solid #2196f3', borderRadius: '10px', backgroundColor: '#e3f2fd', color: '#333' }}>
            {/* FIXED: Added explicit color: 'black' so Vite cannot override it */}
            <h2 style={{ margin: '0 0 15px 0', color: 'black' }}>📈 Employee Progress Report</h2>
            
            {/* FIXED: Button text now changes based on if the table is open or closed */}
            <button onClick={toggleProgressReport} style={{ padding: '10px 20px', cursor: 'pointer', marginBottom: '20px', backgroundColor: isTableVisible ? '#dc3545' : '#2196f3', color: 'white', border: 'none', borderRadius: '5px' }}>
              {isTableVisible ? "Hide Database Records" : "Load Latest Database Records"}
            </button>

            {/* FIXED: The table only renders if isTableVisible is true */}
            {isTableVisible && (
              quizResults.length > 0 ? (
                <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'white', color: '#333' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#f1f1f1', borderBottom: '2px solid #ccc' }}>
                      <th style={{ padding: '10px' }}>ID</th>
                      <th style={{ padding: '10px' }}>Employee Name</th>
                      <th style={{ padding: '10px' }}>Score</th>
                      <th style={{ padding: '10px' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quizResults.map((row) => (
                      <tr key={row.id} style={{ borderBottom: '1px solid #eee' }}>
                        <td style={{ padding: '10px' }}>{row.id}</td>
                        <td style={{ padding: '10px' }}>{row.employee_name}</td>
                        <td style={{ padding: '10px' }}>{row.score}%</td>
                        <td style={{ padding: '10px', color: row.passed ? 'green' : 'red', fontWeight: 'bold' }}>
                          {row.passed ? "PASS" : "FAIL"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p style={{ color: 'black' }}>No records found.</p>
              )
            )}
          </div>
          <p style={{ marginTop: '20px', fontWeight: 'bold' }}>Status: {hrStatus}</p>
        </div>
      )}

      {/* VIEW 2: EMPLOYEE CHAT / QUIZ */}
      {currentView === "employee" && (
        <div style={{ border: '1px solid #555', borderRadius: '10px', height: '60vh', display: 'flex', flexDirection: 'column', backgroundColor: '#222' }}>
          
          {!isQuizMode ? (
            <>
              <div style={{ flexGrow: 1, padding: '20px', overflowY: 'auto' }}>
                <button onClick={() => setIsQuizMode(true)} style={{ width: '100%', marginBottom: '15px', backgroundColor: '#ff9800', color: 'white', border: 'none', padding: '10px', cursor: 'pointer', borderRadius: '5px' }}>
                  ⚠️ Developer Test: Force AI Quiz Signal
                </button>

                {messages.map((msg, index) => (
                  <div key={index} style={{ margin: '10px 0', textAlign: msg.role === 'user' ? 'right' : 'left' }}>
                    <span style={{ padding: '10px 15px', borderRadius: '15px', display: 'inline-block', backgroundColor: msg.role === 'user' ? '#007bff' : msg.role === 'system' ? '#ffc107' : '#444', color: msg.role === 'system' ? 'black' : 'white', maxWidth: '70%' }}>
                      {msg.text}
                    </span>
                  </div>
                ))}
              </div>

              <div style={{ padding: '15px', borderTop: '1px solid #555', display: 'flex' }}>
                <input 
                  type="text" value={chatInput} onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask a question..."
                  style={{ flexGrow: 1, padding: '10px', borderRadius: '5px', border: '1px solid #555', marginRight: '10px', backgroundColor: '#333', color: 'white' }}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                />
                <button onClick={handleSendMessage} disabled={isTyping} style={{ padding: '10px 20px', cursor: 'pointer', backgroundColor: '#007bff', color: 'white', border: 'none', borderRadius: '5px' }}>Send</button>
              </div>
            </>
          ) : (
            <div style={{ flexGrow: 1, padding: '40px', backgroundColor: '#e3f2fd', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#333', borderRadius: '10px' }}>
              <h2>🧠 AI Knowledge Check</h2>
              <h3 style={{ marginBottom: '30px', textAlign: 'center' }}>{currentQuiz.question}</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', width: '100%' }}>
                {currentQuiz.options.map((option, index) => (
                  <button key={index} onClick={() => handleQuizAnswer(option)} style={{ padding: '15px', fontSize: '16px', cursor: 'pointer', backgroundColor: 'white', border: '2px solid #2196f3', borderRadius: '8px', color: 'black' }}>
                    {option}
                  </button>
                ))}
              </div>
            </div>
          )}

        </div>
      )}

    </div>
  )
}

export default App