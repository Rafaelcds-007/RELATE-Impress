export default function Select({ label, options, ...props }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: "block", marginBottom: 4 }}>{label}</label>
      <select
        {...props}
        style={{
          padding: 8,
          width: "100%",
          borderRadius: 6,
          border: "1px solid #ccc",
        }}
      >
        {options.map((op) => (
          <option key={op} value={op}>
            {op}
          </option>
        ))}
      </select>
    </div>
  );
}
