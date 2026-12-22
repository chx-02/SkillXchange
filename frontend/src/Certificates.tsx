import { useEffect, useState } from "react";
import { apiGet } from "./api";

type ProgressItem = {
    _id: string;
    completedHours: number;
    totalHours: number;
    certificateIssued: boolean;
    skill: { title: string };
};

function Certificates() {
    const [progress, setProgress] = useState<ProgressItem[]>([]);
    const [loading, setLoading] = useState(true);
    const name = localStorage.getItem("userName") || "Learner";

    useEffect(() => {
        apiGet("/api/progress", true).then(({ ok, data }) => {
            if (ok && Array.isArray(data)) setProgress(data);
            setLoading(false);
        });
    }, []);

    const certificates = progress.filter((item) => item.certificateIssued);

    return (
        <div className="sx-page">
            <h1>My certificates</h1>
            {loading && <p>Loading certificates...</p>}
            {!loading && certificates.length === 0 && (
                <div className="sx-card">
                    <h3>No certificates yet</h3>
                    <p>Complete 20 verified learning hours to earn a certificate.</p>
                </div>
            )}
            {certificates.map((certificate) => (
                <div key={certificate._id} className="sx-card" style={{ textAlign: "center", padding: 40 }}>
                    <h2>Certificate of Completion</h2>
                    <p>This certifies that</p>
                    <h1>{name}</h1>
                    <p>completed</p>
                    <h2>{certificate.skill?.title}</h2>
                    <p>
                        {certificate.completedHours} verified learning hours on SkillXchange
                    </p>
                    <p>
                        <strong>Learn by Teaching, Teach by Learning</strong>
                    </p>
                    <button type="button" className="sx-primary" onClick={() => window.print()}>
                        Print certificate
                    </button>
                </div>
            ))}
        </div>
    );
}

export default Certificates;
