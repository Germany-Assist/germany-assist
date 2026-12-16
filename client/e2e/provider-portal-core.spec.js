import { Buffer } from "node:buffer";
import { test, expect } from "@playwright/test";
import { installApiMocks } from "./support/mocks.js";

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

test("verification centre keeps each credential status and mixed category states truthful", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.route("**/api/meta/", (route) =>
    json(route, {
      categories: [
        {
          id: "cat_german",
          title: "german-language",
          label: "German Language",
          subcategories: [],
        },
      ],
      serviceProviderTypes: ["company"],
    }),
  );
  await page.route("**/api/verification-requests/provider/meta", (route) =>
    json(route, {
      success: true,
      data: {
        credentials: [
          { key: "teaching_certificate", label: "Teaching certificate" },
          { key: "examiner_certification", label: "Examiner certification" },
          { key: "germanistics_degree", label: "Germanistics degree" },
          {
            key: "exam_center_accreditation",
            label: "Exam centre accreditation",
          },
        ],
        categories: [
          {
            title: "german-language",
            label: "German language teaching credential",
            categoryId: "cat_german",
            credentials: [
              "teaching_certificate",
              "examiner_certification",
              "germanistics_degree",
              "exam_center_accreditation",
            ],
          },
        ],
      },
    }),
  );
  const now = new Date().toISOString();
  await page.route("**/api/verification-requests/provider/profile", (route) =>
    json(route, {
      success: true,
      data: [
        {
          id: "req_identity",
          type: "identity",
          status: "approved",
          credentialKey: null,
          relatedId: null,
          updatedAt: now,
          assets: [],
        },
        {
          id: "req_teaching",
          type: "category",
          status: "approved",
          relatedId: "cat_german",
          credentialKey: "teaching_certificate",
          updatedAt: now,
          assets: [],
        },
        {
          id: "req_examiner",
          type: "category",
          status: "pending",
          relatedId: "cat_german",
          credentialKey: "examiner_certification",
          updatedAt: now,
          assets: [],
        },
        {
          id: "req_degree",
          type: "category",
          status: "approved",
          relatedId: "cat_german",
          credentialKey: "germanistics_degree",
          updatedAt: now,
          assets: [],
        },
        {
          id: "req_exam_center",
          type: "category",
          status: "adminRequest",
          relatedId: "cat_german",
          credentialKey: "exam_center_accreditation",
          adminNote: "Upload the current accreditation certificate.",
          updatedAt: now,
          assets: [],
        },
      ],
    }),
  );

  await page.goto("/dashboard/verification");

  await expect(page.getByText("German Language").first()).toBeVisible();
  await expect(page.getByText("Approved: 2").first()).toBeVisible();
  await expect(page.getByText("Under review: 1").first()).toBeVisible();
  await expect(page.getByText("New document requested: 1").first()).toBeVisible();
  await expect(
    page
      .getByText("Teaching certificate (Goethe/TELC/TestDaF)")
      .first(),
  ).toBeVisible();
  await expect(
    page
      .getByText("Examiner certification (Goethe/TELC/TestDaF)")
      .first(),
  ).toBeVisible();
  await expect(
    page.getByText("Exam centre accreditation").first(),
  ).toBeVisible();

  await page.getByRole("button", { name: /upload replacement/i }).click();
  await expect(
    page.getByLabel(/credential you are submitting/i),
  ).toHaveValue("exam_center_accreditation");
  await expect(page.getByLabel(/^category/i)).toHaveValue("cat_german");
});

test("opening the timeline cohort chat tab does not create a conversation", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const requests = [];
  await page.route("**/api/chat/conversations/timeline/**", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    requests.push({ method: request.method(), path: url.pathname });
    if (request.method() === "GET") {
      return json(route, { conversation: null });
    }
    return route.fallback();
  });

  await page.goto("/dashboard/services/srv_timeline/timelines/tl_1");
  await expect(
    page.getByRole("heading", { level: 1, name: /april sprint/i }),
  ).toBeVisible();

  await page.getByRole("button", { name: /cohort chat/i }).click();
  await expect(page.getByText(/no conversation yet/i).first()).toBeVisible();
  await expect
    .poll(() => requests.some((item) => item.method === "GET"))
    .toBe(true);
  expect(requests.some((item) => item.method === "POST")).toBe(false);

  await page.getByRole("button", { name: /start cohort chat/i }).click();
  await expect(
    page.getByRole("link", { name: /open cohort chat/i }),
  ).toBeVisible();
  expect(
    requests.filter((item) => item.method === "POST").length,
  ).toBe(1);
});

test("cohort chat attributes messages to the right sender and keeps own messages clean", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const cohortConversation = {
    id: "conv_cohort",
    context: "timeline",
    participants: [
      { id: 2, name: "Carla Client", email: "client@example.com", role: "client" },
      { id: 9, name: "Omar Haddad", email: "omar@example.com", role: "client" },
    ],
    conversation: [
      {
        id: "msg_carla",
        body: "Hello from Carla",
        senderId: 2,
        timestamp: String(Date.now() - 2000),
        seen: true,
      },
      {
        id: "msg_omar",
        body: "Hello from Omar",
        senderId: 9,
        timestamp: String(Date.now() - 1000),
        seen: true,
      },
      {
        id: "msg_mine",
        body: "Provider answer",
        senderId: 7,
        timestamp: String(Date.now()),
        seen: false,
      },
    ],
    updatedAt: new Date().toISOString(),
  };
  await page.route("**/api/chat/conversations", (route) =>
    json(route, {
      data: [
        {
          ...cohortConversation,
          lastMessage: cohortConversation.conversation[2],
          unread: 0,
        },
      ],
    }),
  );
  await page.route("**/api/chat/conversations/conv_cohort", (route) =>
    json(route, cohortConversation),
  );

  await page.goto("/dashboard/messages");
  await page.getByRole("button", { name: /carla client/i }).first().click();

  await expect(page.getByText("Hello from Carla").last()).toBeVisible();
  await expect(page.getByText("Hello from Omar").last()).toBeVisible();
  await expect(page.getByText("Provider answer").last()).toBeVisible();
  await expect(
    page.getByText("Omar Haddad").filter({ visible: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("Carla Client").filter({ visible: true }).first(),
  ).toBeVisible();
});

test("timeline composer rejects unsupported, oversized and excess attachments inline", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  await page.goto("/dashboard/services/srv_timeline/timelines/tl_1");
  await expect(
    page.getByRole("heading", { level: 1, name: /april sprint/i }),
  ).toBeVisible();

  const input = page.getByLabel(/attach media/i).first();
  await expect(input).toHaveAttribute("accept", /application\/pdf/);
  await expect(input).toHaveAttribute("accept", /video\/mp4/);

  await input.setInputFiles({
    name: "notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("not allowed"),
  });
  await expect(page.getByRole("alert").first()).toContainText(
    /notes\.txt is not supported/i,
  );
  await expect(page.getByText("notes.txt", { exact: true })).toHaveCount(0);

  const pdf = (name) => ({
    name,
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4 fixture"),
  });
  await input.setInputFiles([pdf("doc1.pdf"), pdf("doc2.pdf"), pdf("doc3.pdf")]);
  await expect(page.getByText("doc1.pdf")).toBeVisible();
  await expect(page.getByText("doc3.pdf")).toBeVisible();

  await input.setInputFiles([pdf("doc4.pdf")]);
  await expect(page.getByRole("alert").first()).toContainText(
    /up to 3 PDF documents/i,
  );
  await expect(page.getByText("doc4.pdf", { exact: true })).toHaveCount(0);

  await input.setInputFiles({
    name: "huge.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.alloc(3_100_000, 1),
  });
  await expect(page.getByRole("alert").first()).toContainText(
    /huge\.pdf is too large/i,
  );
  await expect(page.getByText("huge.pdf", { exact: true })).toHaveCount(0);
});

test("deleting a parent comment removes all nested replies locally", async ({
  page,
}) => {
  await installApiMocks(page, { role: "provider" });
  const clientUser = {
    id: "usr_2",
    firstName: "Carla",
    lastName: "Client",
    email: "client@example.com",
    role: "client",
  };
  const comments = [
    {
      id: "cmt_parent",
      commentBody: "Parent comment",
      createdAt: "2026-11-23T09:00:00.000Z",
      isPinned: false,
      assets: [],
      user: clientUser,
    },
    {
      id: "cmt_child",
      parentId: "cmt_parent",
      commentBody: "Child reply",
      createdAt: "2026-11-23T09:01:00.000Z",
      isPinned: false,
      assets: [],
      user: clientUser,
    },
    {
      id: "cmt_grand",
      parentId: "cmt_child",
      commentBody: "Grandchild reply",
      createdAt: "2026-11-23T09:02:00.000Z",
      isPinned: false,
      assets: [],
      user: clientUser,
    },
    {
      id: "cmt_sibling",
      commentBody: "Sibling comment",
      createdAt: "2026-11-23T09:03:00.000Z",
      isPinned: false,
      assets: [],
      user: clientUser,
    },
  ];
  await page.route("**/api/post/comment/getPostComments/post_1", (route) =>
    json(route, comments),
  );

  await page.goto("/dashboard/services/srv_timeline/timelines/tl_1");
  await page.getByRole("button", { name: /1 comment/i }).click();
  await expect(page.getByText("Parent comment", { exact: true })).toBeVisible();
  await expect(page.getByText("Child reply", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Grandchild reply", { exact: true }),
  ).toBeVisible();

  await page
    .getByText("Parent comment", { exact: true })
    .locator("..")
    .getByRole("button", { name: /^delete$/i })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /^delete comment$/i }).click();

  await expect(
    page.getByText("Parent comment", { exact: true }),
  ).toHaveCount(0);
  await expect(page.getByText("Child reply", { exact: true })).toHaveCount(0);
  await expect(
    page.getByText("Grandchild reply", { exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByText("Sibling comment", { exact: true }),
  ).toBeVisible();
});
