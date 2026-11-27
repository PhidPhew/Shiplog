const links = ["Product", "Pricing", "Changelog", "Docs", "Privacy", "Terms"];

export default function Footer() {
  return (
    <footer className="border-t border-line/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 text-sm text-fog md:flex-row md:items-center md:justify-between">
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {links.map((l) => (
            <li key={l}>
              <a href="#" className="hover:text-chalk">
                {l}
              </a>
            </li>
          ))}
        </ul>
        {/* สำคัญ: บอกชัดว่าเป็นงานตัวอย่าง ไม่ใช่สินค้าจริง (แก้ลิงก์เป็น portfolio ของคุณ) */}
        <p>
          © 2026 Shiplog. Concept project by{" "}
          <a href="#" className="text-chalk underline underline-offset-4">
            Nannam
          </a>
          , not a real product.
        </p>
      </div>
    </footer>
  );
}
