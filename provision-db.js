import "dotenv/config";
import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  Client,
  Databases,
  Storage,
  Users,
  Permission,
  Role,
  Query,
  IndexType,
  ID,
} from "node-appwrite";
import { InputFile } from "node-appwrite/file";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const ENDPOINT =
  process.env.VITE_APPWRITE_ENDPOINT || "https://fra.cloud.appwrite.io/v1";
const PROJECT_ID =
  process.env.VITE_APPWRITE_PROJECT_ID || "698b69a10008468221b4";
const DATABASE_ID =
  process.env.VITE_APPWRITE_ID_DATABASE || "698e0c0400114d2f5bbe";
const BUCKET_ID =
  process.env.VITE_APPWRITE_ID_BUCKET || "698e0c34002249a22585";
const ADMIN_EMAIL = process.env.VITE_ADMIN_EMAIL || "djaycosmetics@gmail.com";
const API_KEY =
  process.env.VITE_API_KEY_ADMIN || process.env.VITE_APPWRITE_API_KEY;

if (!API_KEY) {
  console.error("API key ausente: defina VITE_API_KEY_ADMIN no .env");
  process.exit(1);
}

const client = new Client()
  .setEndpoint(ENDPOINT)
  .setProject(PROJECT_ID)
  .setKey(API_KEY);
const databases = new Databases(client);
const storage = new Storage(client);
const users = new Users(client);

const COLLECTIONS = {
  products: {
    name: "Products",
    documentSecurity: false,
    permissions: [
      Permission.read(Role.any()),
      Permission.create(Role.label("admin")),
      Permission.update(Role.label("admin")),
      Permission.delete(Role.label("admin")),
    ],
    attributes: [
      { key: "name", type: "string", size: 255, required: true },
      { key: "category", type: "string", size: 100, required: true },
      { key: "stock", type: "integer", required: true, default: 0 },
      { key: "price", type: "double", required: true, default: 0 },
      { key: "image_url", type: "string", size: 2000, required: false },
      { key: "admin_id", type: "string", size: 50, required: false },
      { key: "description", type: "string", size: 1000, required: false },
      { key: "imageId", type: "string", size: 50, required: false },
      { key: "imageUrl", type: "string", size: 2000, required: false },
      { key: "createdBy", type: "string", size: 50, required: false },
    ],
    indexes: [
      { key: "name_idx", type: IndexType.Key, attributes: ["name"] },
      { key: "category_idx", type: IndexType.Key, attributes: ["category"] },
    ],
  },
  carts: {
    name: "Shopping Carts",
    documentSecurity: true,
    permissions: [
      Permission.read(Role.users()),
      Permission.create(Role.users()),
      Permission.update(Role.users()),
      Permission.delete(Role.users()),
    ],
    attributes: [
      { key: "user_id", type: "string", size: 50, required: true },
      { key: "items", type: "string", size: 100000, required: false },
    ],
    indexes: [
      { key: "user_id_idx", type: IndexType.Key, attributes: ["user_id"] },
    ],
  },
  users: {
    name: "Users",
    documentSecurity: true,
    permissions: [Permission.create(Role.users())],
    attributes: [
      { key: "uid", type: "string", size: 50, required: true },
      { key: "email", type: "string", size: 255, required: true },
      { key: "name", type: "string", size: 255, required: false },
    ],
    indexes: [{ key: "uid_idx", type: IndexType.Unique, attributes: ["uid"] }],
  },
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function api(method, path, body) {
  const response = await fetch(`${ENDPOINT}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      "x-appwrite-project": PROJECT_ID,
      "x-appwrite-key": API_KEY,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.ok) return response.json();
  const problem = await response.json().catch(() => ({}));
  const error = new Error(problem.message || `HTTP ${response.status}`);
  error.code = response.status;
  error.type = problem.type;
  throw error;
}

async function ensureDatabase() {
  try {
    await api("GET", `/databases/${DATABASE_ID}`);
    console.log("Database OK");
  } catch (error) {
    if (error.code !== 404) throw error;
    await api("POST", "/databases", {
      databaseId: DATABASE_ID,
      name: "Djay Cosmeticos",
    });
    console.log("Database criada");
  }
}

async function createAttribute(collectionId, attribute) {
  const common = [DATABASE_ID, collectionId];
  try {
    if (attribute.type === "string") {
      await databases.createStringAttribute(
        ...common,
        attribute.key,
        attribute.size,
        attribute.required,
      );
    } else if (attribute.type === "integer") {
      await databases.createIntegerAttribute(
        ...common,
        attribute.key,
        attribute.required,
        -2147483648,
        2147483647,
        attribute.required ? undefined : attribute.default,
      );
    } else if (attribute.type === "double") {
      await databases.createFloatAttribute(
        ...common,
        attribute.key,
        attribute.required,
        undefined,
        undefined,
        attribute.required ? undefined : attribute.default,
      );
    }
    console.log(`  atributo ${attribute.key} criado`);
  } catch (error) {
    if (error.code !== 409) throw error;
  }
}

async function waitForAttributes(collectionId, keys) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const collection = await databases.getCollection(DATABASE_ID, collectionId);
    const statuses = new Map(
      collection.attributes.map((attribute) => [attribute.key, attribute.status]),
    );
    if (keys.every((key) => statuses.get(key) === "available")) return;
    await sleep(1000);
  }
  throw new Error(`Atributos nao ficaram disponiveis em ${collectionId}`);
}

async function ensureCollections() {
  for (const [id, config] of Object.entries(COLLECTIONS)) {
    try {
      await databases.getCollection(DATABASE_ID, id);
      await databases.updateCollection(
        DATABASE_ID,
        id,
        config.name,
        config.permissions,
        config.documentSecurity,
        true,
      );
      console.log(`Colecao ${id} atualizada`);
    } catch (error) {
      if (error.code !== 404) throw error;
      await databases.createCollection(
        DATABASE_ID,
        id,
        config.name,
        config.permissions,
        config.documentSecurity,
        true,
      );
      console.log(`Colecao ${id} criada`);
    }

    for (const attribute of config.attributes) {
      await createAttribute(id, attribute);
    }

    await waitForAttributes(
      id,
      config.attributes.map((attribute) => attribute.key),
    );

    for (const index of config.indexes) {
      try {
        await databases.createIndex(
          DATABASE_ID,
          id,
          index.key,
          index.type,
          index.attributes,
        );
        console.log(`  indice ${index.key} criado`);
      } catch (error) {
        if (error.code !== 409) throw error;
      }
    }
  }
}

async function ensureBucket() {
  const permissions = [
    Permission.read(Role.any()),
    Permission.create(Role.users()),
  ];
  try {
    await storage.getBucket(BUCKET_ID);
    await storage.updateBucket(
      BUCKET_ID,
      "produtos",
      permissions,
      false,
      true,
      5 * 1024 * 1024,
      ["png", "jpg", "jpeg", "webp"],
    );
    console.log("Bucket OK");
  } catch (error) {
    if (error.code !== 404) throw error;
    await storage.createBucket(
      BUCKET_ID,
      "produtos",
      permissions,
      false,
      true,
      5 * 1024 * 1024,
      ["png", "jpg", "jpeg", "webp"],
    );
    console.log("Bucket criado");
  }
}

async function ensureAdminLabel() {
  try {
    const response = await users.list([Query.equal("email", ADMIN_EMAIL)]);
    const admin = response.users[0];
    if (!admin) {
      console.warn(`Admin ${ADMIN_EMAIL} nao encontrado no Appwrite Auth`);
      return "";
    }
    const labels = new Set(admin.labels || []);
    labels.add("admin");
    await users.updateLabels(admin.$id, [...labels]);
    console.log(`Admin ${ADMIN_EMAIL} com label admin`);
    return admin.$id;
  } catch (error) {
    console.warn(`Nao foi possivel atualizar labels do admin: ${error.message}`);
    return "";
  }
}

async function seedProducts(adminId) {
  const raw = await readFile(join(ROOT, "src/produtos.json"), "utf8");
  const categories = JSON.parse(raw);
  let created = 0;
  let skipped = 0;

  for (const [groupIndex, group] of categories.entries()) {
    for (const [itemIndex, item] of group.produtos.entries()) {
      const documentId = `${groupIndex}-${itemIndex}`;
      const existing = await databases.listDocuments(DATABASE_ID, "products", [
        Query.equal("name", item.nome),
      ]);
      if (existing.total > 0) {
        skipped += 1;
        continue;
      }

      const imagePath = join(ROOT, "public", item.img.replace(/^\//, ""));
      const file = await storage.createFile(
        BUCKET_ID,
        ID.unique(),
        InputFile.fromBuffer(await readFile(imagePath), basename(imagePath)),
      );
      const imageUrl = `${ENDPOINT}/storage/buckets/${BUCKET_ID}/files/${file.$id}/view?project=${PROJECT_ID}`;

      await databases.createDocument(
        DATABASE_ID,
        "products",
        ID.custom(documentId),
        {
          name: item.nome,
          category: group.categoria,
          stock: 10,
          price: Number(item.preco.replace(/[^\d]/g, "")) || 0,
          description: item.copy,
          image_url: imageUrl,
          imageId: file.$id,
          imageUrl,
          admin_id: adminId,
        },
      );
      created += 1;
    }
  }
  console.log(`Produtos: ${created} criados, ${skipped} ja existiam`);
}

async function verify() {
  const [products, carts, profiles, bucket] = await Promise.all([
    databases.listDocuments(DATABASE_ID, "products"),
    databases.listDocuments(DATABASE_ID, "carts"),
    databases.listDocuments(DATABASE_ID, "users"),
    storage.getBucket(BUCKET_ID),
  ]);
  console.log(
    `Verificacao: products=${products.total}, carts=${carts.total}, users=${profiles.total}, bucket=${bucket.name}`,
  );
}

async function provision() {
  console.log(`Appwrite ${ENDPOINT} / projeto ${PROJECT_ID}`);
  await ensureDatabase();
  await ensureCollections();
  await ensureBucket();
  const adminId = await ensureAdminLabel();
  await seedProducts(adminId);
  await verify();
  console.log("Provisionamento concluido");
}

try {
  await provision();
} catch (error) {
  console.error(`Falha no provisionamento: ${error.message}`);
  if (error.type) console.error(`Tipo: ${error.type}`);
  process.exitCode = 1;
}
