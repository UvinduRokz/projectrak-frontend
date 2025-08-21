import React, { useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  Building,
  User as UserIcon,
  FileText,
  Upload,
  Link2,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import type { RegisterDto } from "@/shared/types/dto";
import { Formik, Form, FormikHelpers } from "formik";
import * as Yup from "yup";

interface SignUpProps {
  onSwitchToSignIn: () => void;
  onSuccess: () => void;
}

interface FormValues {
  company_name: string;
  company_domain: string;
  company_passkey: string;

  username: string;
  email: string;
  password: string;

  // API tab:
  users_endpoint: string;
  users_name_key: string;
  users_email_key: string;
  users_headers_json: string;

  // File tab:
  json_file: File | null;
  file_name_key: string;
  file_email_key: string;
}

const SignUp: React.FC<SignUpProps> = ({ onSwitchToSignIn, onSuccess }) => {
  const [source, setSource] = useState<"api" | "file">("api");
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, login } = useAuth();

  const validationSchema = Yup.object<FormValues>({
    company_name: Yup.string().required("Required"),
    company_domain: Yup.string()
      .matches(
        /^[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9]\.[a-zA-Z]{2,}$/,
        "Invalid domain"
      )
      .required("Required"),
    company_passkey: Yup.string().required("Required"),
    username: Yup.string().required("Required"),
    email: Yup.string().email("Invalid").required("Required"),
    password: Yup.string().min(8, "Min 8 chars").required("Required"),

    // API mode:
    users_endpoint: Yup.string().when([], {
      is: () => source === "api",
      then: (schema) =>
        schema
          .required("Required")
          .test("is-valid-url", "Must be a valid URL", (value) => {
            if (!value) return false;
            try {
              new URL(value);
              return true;
            } catch {
              return false;
            }
          }),
      otherwise: (schema) => schema.notRequired(),
    }),
    users_name_key: Yup.string().when([], {
      is: () => source === "api",
      then: (sch) => sch.required("Required"),
    }),
    users_email_key: Yup.string().when([], {
      is: () => source === "api",
      then: (sch) => sch.required("Required"),
    }),
    users_headers_json: Yup.string().when([], {
      is: () => source === "api",
      then: (sch) =>
        sch.test(
          "is-json",
          "Must be valid JSON",
          (v) =>
            !v ||
            (() => {
              JSON.parse(v);
              return true;
            })()
        ),
    }),

    // File mode:
    json_file: Yup.mixed<File | null>()
      .nullable()
      .when([], {
        is: () => source === "file",
        then: (schema) => schema.required("File required"),
        otherwise: (schema) => schema.notRequired(),
      }),
    file_name_key: Yup.string().when([], {
      is: () => source === "file",
      then: (sch) => sch.required("Required"),
    }),
    file_email_key: Yup.string().when([], {
      is: () => source === "file",
      then: (sch) => sch.required("Required"),
    }),
  });

  const initialValues: FormValues = {
    company_name: "",
    company_domain: "",
    company_passkey: "",
    username: "",
    email: "",
    password: "",
    users_endpoint: "",
    users_name_key: "name",
    users_email_key: "email",
    users_headers_json: "",
    json_file: null,
    file_name_key: "name",
    file_email_key: "email",
  };

  const handleSubmit = async (
    values: FormValues,
    { setSubmitting }: FormikHelpers<FormValues>
  ) => {
    setServerError(null);
    setSubmitting(true);

    let import_config: RegisterDto["import_config"] | undefined;

    if (source === "api") {
      import_config = {
        users_endpoint: values.users_endpoint,
        users_name_key: values.users_name_key,
        users_email_key: values.users_email_key,
        users_headers_json: values.users_headers_json || undefined,
      };
    } else {
      // read the JSON file text
      const text = await new Promise<string>((res, rej) => {
        if (!values.json_file) return res("");
        const reader = new FileReader();
        reader.onload = () => res(reader.result as string);
        reader.onerror = () => rej(reader.error);
        reader.readAsText(values.json_file!);
      });

      import_config = {
        json_file: text,
        users_name_key: values.file_name_key,
        users_email_key: values.file_email_key,
      };
    }

    const dto: RegisterDto = {
      username: values.username,
      email: values.email,
      password: values.password,
      company_name: values.company_name,
      company_domain: values.company_domain,
      company_passkey: values.company_passkey,
      import_config,
    };

    const { success, message } = await register(dto);
    if (!success) {
      setServerError(message || "Registration failed");
      setSubmitting(false);
      return;
    }

    // auto-login
    const { success: ok, message: loginMsg } = await login({
      username: values.username,
      password: values.password,
    });
    setSubmitting(false);

    if (ok) onSuccess();
    else setServerError(loginMsg || "Login after registration failed");
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 fade-in">
      <div className="w-full max-w-2xl">
        <Card className="card-gradient border-border/50">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold">
              Join projecTraK
            </CardTitle>
            <CardDescription>
              Create your company account and import users
            </CardDescription>
          </CardHeader>
          <CardContent>
            {serverError && (
              <div className="mb-4 text-red-500 text-center">{serverError}</div>
            )}

            <Formik
              initialValues={initialValues}
              validationSchema={validationSchema}
              onSubmit={handleSubmit}
            >
              {({
                values,
                errors,
                touched,
                handleChange,
                handleBlur,
                setFieldValue,
                isSubmitting,
              }) => (
                <Form className="space-y-6">
                  {/* Company Info */}
                  <div className="flex items-center mb-2">
                    <Building className="h-5 w-5 text-primary" />
                    <span className="font-semibold text-lg ml-2">
                      Company details
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <Label htmlFor="company_name">Company Name</Label>
                      <Input
                        id="company_name"
                        name="company_name"
                        value={values.company_name}
                        onChange={handleChange}
                        onBlur={handleBlur}
                      />
                      {touched.company_name && errors.company_name && (
                        <div className="text-red-500 text-sm">
                          {errors.company_name}
                        </div>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="company_domain">Domain</Label>
                      <Input
                        id="company_domain"
                        name="company_domain"
                        value={values.company_domain}
                        onChange={handleChange}
                        onBlur={handleBlur}
                      />
                      {touched.company_domain && errors.company_domain && (
                        <div className="text-red-500 text-sm">
                          {errors.company_domain}
                        </div>
                      )}
                    </div>
                    <div className="md:col-span-2">
                      <Label htmlFor="company_passkey">Passkey</Label>
                      <Input
                        id="company_passkey"
                        name="company_passkey"
                        type="password"
                        value={values.company_passkey}
                        onChange={handleChange}
                        onBlur={handleBlur}
                      />
                      {touched.company_passkey && errors.company_passkey && (
                        <div className="text-red-500 text-sm">
                          {errors.company_passkey}
                        </div>
                      )}
                    </div>
                  </div>

                  <Separator />

                  {/* Admin Account */}
                  <div className="flex items-center mb-2">
                    <UserIcon className="h-5 w-5 text-primary" />
                    <span className="font-semibold text-lg ml-2">
                      Admin account
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <Label htmlFor="username">Username</Label>
                      <Input
                        id="username"
                        name="username"
                        value={values.username}
                        onChange={handleChange}
                        onBlur={handleBlur}
                      />
                      {touched.username && errors.username && (
                        <div className="text-red-500 text-sm">
                          {errors.username}
                        </div>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        value={values.email}
                        onChange={handleChange}
                        onBlur={handleBlur}
                      />
                      {touched.email && errors.email && (
                        <div className="text-red-500 text-sm">
                          {errors.email}
                        </div>
                      )}
                    </div>
                    <div className="md:col-span-2">
                      <Label htmlFor="password">Password</Label>
                      <Input
                        id="password"
                        name="password"
                        type="password"
                        value={values.password}
                        onChange={handleChange}
                        onBlur={handleBlur}
                      />
                      {touched.password && errors.password && (
                        <div className="text-red-500 text-sm">
                          {errors.password}
                        </div>
                      )}
                    </div>
                  </div>

                  <Separator />

                  {/* Data Source */}
                  <div className="flex items-center mb-2">
                    <FileText className="h-5 w-5 text-primary" />
                    <span className="font-semibold text-lg ml-2">
                      Employee Data source
                    </span>
                  </div>
                  <Tabs
                    value={source}
                    onValueChange={(v) => {
                      setSource(v as "api" | "file");
                      setFieldValue("json_file", null);
                    }}
                    className="w-full"
                  >
                    <TabsList className="grid w-full grid-cols-2 bg-muted">
                      <TabsTrigger value="api">
                        <Link2 className="mr-2" /> API
                      </TabsTrigger>
                      <TabsTrigger value="file">
                        <Upload className="mr-2" /> JSON
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="api" className="space-y-4">
                      <div>
                        <Label htmlFor="users_endpoint">Users Endpoint</Label>
                        <Input
                          id="users_endpoint"
                          name="users_endpoint"
                          value={values.users_endpoint}
                          onChange={handleChange}
                          onBlur={handleBlur}
                        />
                        {touched.users_endpoint && errors.users_endpoint && (
                          <div className="text-red-500 text-sm">
                            {errors.users_endpoint}
                          </div>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="users_name_key">Name Key</Label>
                          <Input
                            id="users_name_key"
                            name="users_name_key"
                            value={values.users_name_key}
                            onChange={handleChange}
                            onBlur={handleBlur}
                          />
                          {touched.users_name_key && errors.users_name_key && (
                            <div className="text-red-500 text-sm">
                              {errors.users_name_key}
                            </div>
                          )}
                        </div>
                        <div>
                          <Label htmlFor="users_email_key">Email Key</Label>
                          <Input
                            id="users_email_key"
                            name="users_email_key"
                            value={values.users_email_key}
                            onChange={handleChange}
                            onBlur={handleBlur}
                          />
                          {touched.users_email_key &&
                            errors.users_email_key && (
                              <div className="text-red-500 text-sm">
                                {errors.users_email_key}
                              </div>
                            )}
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="users_headers_json">
                          Headers (JSON)
                        </Label>
                        <Input
                          id="users_headers_json"
                          name="users_headers_json"
                          value={values.users_headers_json}
                          onChange={handleChange}
                          onBlur={handleBlur}
                        />
                        {touched.users_headers_json &&
                          errors.users_headers_json && (
                            <div className="text-red-500 text-sm">
                              {errors.users_headers_json}
                            </div>
                          )}
                      </div>
                    </TabsContent>

                    <TabsContent value="file" className="space-y-4">
                      <div>
                        <Label htmlFor="json_file">Upload JSON</Label>
                        <Input
                          id="json_file"
                          name="json_file"
                          type="file"
                          accept=".json"
                          onChange={(e) =>
                            setFieldValue(
                              "json_file",
                              e.currentTarget.files?.[0] || null
                            )
                          }
                        />
                        {touched.json_file && errors.json_file && (
                          <div className="text-red-500 text-sm">
                            {String(errors.json_file)}
                          </div>
                        )}
                      </div>
                      <div>
                        <Label htmlFor="file_name_key">Name Key</Label>
                        <Input
                          id="file_name_key"
                          name="file_name_key"
                          value={values.file_name_key}
                          onChange={handleChange}
                          onBlur={handleBlur}
                        />
                        {touched.file_name_key && errors.file_name_key && (
                          <div className="text-red-500 text-sm">
                            {errors.file_name_key}
                          </div>
                        )}
                      </div>
                      <div>
                        <Label htmlFor="file_email_key">Email Key</Label>
                        <Input
                          id="file_email_key"
                          name="file_email_key"
                          value={values.file_email_key}
                          onChange={handleChange}
                          onBlur={handleBlur}
                        />
                        {touched.file_email_key && errors.file_email_key && (
                          <div className="text-red-500 text-sm">
                            {errors.file_email_key}
                          </div>
                        )}
                      </div>
                    </TabsContent>
                  </Tabs>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Creating Account..." : "Create Account"}
                  </Button>
                </Form>
              )}
            </Formik>

            <div className="mt-6 text-center">
              <span className="text-muted-foreground">
                Already have an account?{" "}
              </span>
              <Button
                variant="link"
                onClick={onSwitchToSignIn}
                className="text-primary p-0 h-auto"
              >
                Sign in
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SignUp;
