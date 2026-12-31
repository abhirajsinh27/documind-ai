
import { useEffect, useState } from "react";
import { getMyProfile } from "../../services/authService";

export default function Settings() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await getMyProfile();
        setProfile(data);
      } catch (err) {
        setError(
          err.response?.data?.detail || "Unable to load profile."
        );
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">
          Settings
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your account information.
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-gray-900">
          Account Information
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Your registered account details.
        </p>

        {loading ? (
          <p className="mt-6 text-sm text-gray-500">
            Loading account information...
          </p>
        ) : error ? (
          <p className="mt-6 text-sm text-red-600">{error}</p>
        ) : (
          <div className="mt-6 space-y-5">
            <div>
              <p className="text-sm text-gray-500">Full Name</p>
              <p className="mt-1 font-medium text-gray-900">
                {profile?.name || "Not available"}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Email Address</p>
              <p className="mt-1 font-medium text-gray-900">
                {profile?.email || "Not available"}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Account ID</p>
              <p className="mt-1 font-medium text-gray-900">
                {profile?.id ?? "Not available"}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
