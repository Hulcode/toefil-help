import { prisma } from "@/lib/prisma";
import { updateStudentStatusAction } from "@/actions/admin/student-actions";

export const dynamic = "force-dynamic";

export default async function StudentsPage() {
  const students = await prisma.user.findMany({
    where: { role: "STUDENT" },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-6xl p-6">
      <h1 className="mb-6 text-3xl font-bold">Students</h1>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/40">
            <tr><th className="p-3">Name</th><th>Email</th><th>Status</th><th>Joined</th><th>Action</th></tr>
          </thead>
          <tbody>
            {students.map((student) => (
              <tr className="border-b last:border-0" key={student.id}>
                <td className="p-3">{student.name ?? "Unnamed"}</td>
                <td className="p-3">{student.email}</td>
                <td className="p-3">{student.status}</td>
                <td className="p-3">{student.createdAt.toLocaleDateString()}</td>
                <td className="p-3">
                  <form action={updateStudentStatusAction} className="flex gap-2">
                    <input type="hidden" name="userId" value={student.id} />
                    <select className="h-9 rounded-md border px-2" name="status" defaultValue={student.status}>
                      <option>ACTIVE</option><option>SUSPENDED</option><option>DELETED</option>
                    </select>
                    <button className="h-9 rounded-md border px-3" type="submit">Save</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
