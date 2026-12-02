export default function Home() {
  return (
    <div className="p-4">
      <h1>Home</h1>

      <img
        src="https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=75&fm=webp"
        width="1200"
        height="800"
        fetchPriority="high"
        alt="Developer workspace"
        className="mt-4 rounded-lg"
      />
    </div>
  );
}