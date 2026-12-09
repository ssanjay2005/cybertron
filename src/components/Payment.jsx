import React, { Component } from "react";
import { Navigate } from "react-router-dom";
import { postJSON, postForm } from "../api";

import {
  ArrowLeft,
  Upload,
  Shield,
  CheckCircle,
  Loader2,
} from "lucide-react";
import MatrixRain from "./MatrixRain";
import { withRouter } from "./withRouter";

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

class Payment extends Component {
  constructor(props) {
    super(props);

    this.state = {
      registrationData: undefined,
      transactionId: "",
      screenshot: null,
      previewUrl: null,
      isSubmitting: false,
      errors: {},

      // TXN check
      txnUnique: null,
      txnMsg: "",
      checkingTxn: false,
    };

    this.fileInputRef = React.createRef();
    this.txnDebounceTimer = null;
  }

  componentDidMount() {
    try {
      const data = JSON.parse(localStorage.getItem("registrationData"));
      if (data?.teamName && data.member1 && data.member2) {
        this.setState({ registrationData: data });
        return;
      }
    } catch {
      // A corrupt draft cannot be submitted.
    }
    this.setState({ registrationData: null });
  }

  componentWillUnmount() {
    clearTimeout(this.txnDebounceTimer);
    this.txnCheck?.abort();
    if (this.state.previewUrl) URL.revokeObjectURL(this.state.previewUrl);
  }

  handleFileChange = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (this.state.previewUrl) URL.revokeObjectURL(this.state.previewUrl);
    let error = "";
    if (!IMAGE_TYPES.includes(file.type)) {
      error = "Select a PNG, JPEG or WebP screenshot.";
    } else if (!file.size || file.size > 4 * 1024 * 1024) {
      error = "Screenshot must be between 1 byte and 4 MB.";
    }
    if (error) event.target.value = "";
    this.setState(({ errors }) => ({
      screenshot: error ? null : file,
      previewUrl: error ? null : URL.createObjectURL(file),
      errors: { ...errors, screenshot: error },
    }));
  };

  checkTransaction = (value) => {
    clearTimeout(this.txnDebounceTimer);
    this.txnCheck?.abort();
    const txn = value.trim();
    const valid = /^\S{6,128}$/.test(txn);
    this.setState(({ errors }) => ({
      transactionId: value,
      txnUnique: null,
      txnMsg: "",
      checkingTxn: valid,
      errors: { ...errors, transactionId: txn && !valid ? "Enter 6 to 128 characters without spaces." : "", submission: "" },
    }));
    if (!valid) return;
    const controller = new AbortController();
    this.txnCheck = controller;
    this.txnDebounceTimer = setTimeout(async () => {
      try {
        const data = await postJSON("/check-txn-unique", {
          transactionId: txn,
          registrationId: this.state.registrationData?.registrationId,
        }, controller.signal);
        if (controller.signal.aborted) return;
        if (typeof data.unique !== "boolean") throw new Error("Transaction availability could not be confirmed.");
        this.setState({ txnUnique: data.unique, txnMsg: data.message, checkingTxn: false });
      } catch (error) {
        if (!controller.signal.aborted) this.setState({ txnMsg: error.message, checkingTxn: false });
      }
    }, 500);
  };

  handleSubmit = async (event) => {
    event.preventDefault();
    const { registrationData, transactionId, screenshot, txnUnique, isSubmitting } = this.state;
    if (isSubmitting || txnUnique !== true) return;
    if (!screenshot) {
      this.setState(({ errors }) => ({ errors: { ...errors, screenshot: "Payment screenshot required." } }));
      return;
    }
    this.setState({ isSubmitting: true, errors: {} });
    try {
      let { registrationId, requestId } = registrationData;
      if (!registrationId) {
        requestId ||= crypto.randomUUID().replaceAll("-", "");
        const draft = { ...registrationData, requestId };
        localStorage.setItem("registrationData", JSON.stringify(draft));
        this.setState({ registrationData: draft });
        const result = await postJSON("/register", { ...registrationData, registrationId: requestId });
        if (!result.success || !result.registrationId) throw new Error("Registration could not be saved.");
        registrationId = result.registrationId;
        const savedDraft = { ...draft, registrationId };
        localStorage.setItem("registrationData", JSON.stringify(savedDraft));
        this.setState({ registrationData: savedDraft });
      }

      const formData = new FormData();
      formData.append("registrationId", registrationId);
      formData.append("transactionId", transactionId.trim());
      formData.append("screenshot", screenshot);
      const result = await postForm("/submit-payment", formData);
      if (!result.success) throw new Error(result.error || "Payment could not be submitted.");

      localStorage.removeItem("registrationData");
      this.props.navigate("/success", { replace: true, state: { registrationId } });
    } catch (error) {
      this.setState({ errors: { submission: error.message }, isSubmitting: false });
    }
  };

  // ================= UI =================
  render() {
    const {
      registrationData,
      transactionId,
      previewUrl,
      isSubmitting,
      errors,
      txnUnique,
      txnMsg,
      checkingTxn,
    } = this.state;

    if (registrationData === undefined) return null;
    if (!registrationData) return <Navigate to="/register" replace />;

    return (
      <div className="min-h-screen bg-background relative overflow-hidden">
        <MatrixRain />
        <div className="scan-lines pointer-events-none" />

        <div className="relative z-10 min-h-screen flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-lg">
            <button
              disabled={isSubmitting || Boolean(registrationData.registrationId)}
              onClick={() => this.props.navigate("/register")}
              className="flex items-center gap-2 text-muted-foreground hover:text-primary mb-6"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Registration
            </button>

            <div className="glass-card rounded-lg p-8 neon-border pulse-glow">
              <div className="text-center mb-6">
                <Shield className="w-6 h-6 mx-auto text-primary animate-pulse" />
                <h1 className="text-2xl font-bold text-primary tracking-wider">
                  PAYMENT VERIFICATION
                </h1>
              </div>

              <form onSubmit={this.handleSubmit} className="space-y-6">
                {/* TRANSACTION ID */}
                <div>
                  <input
                    type="text"
                    placeholder="Transaction ID"
                    value={transactionId}
                    disabled={isSubmitting}
                    onChange={(event) => this.checkTransaction(event.target.value)}
                  className={`w-full bg-black text-white border ${
  errors.transactionId || txnUnique === false
    ? "border-red-500"
    : "border-cyan-400/60"
} rounded px-4 py-3 font-mono
focus:outline-none focus:border-cyan-400
focus:shadow-[0_0_15px_rgba(0,255,255,0.6)]
transition`}

                  />

                  {errors.transactionId && (
                    <p role="alert" className="text-red-500 text-xs mt-1">{errors.transactionId}</p>
                  )}
                  {!checkingTxn && txnUnique === null && txnMsg && (
                    <p role="alert" className="text-red-500 text-xs mt-1">
                      {txnMsg}{" "}
                      <button type="button" className="underline" onClick={() => this.checkTransaction(transactionId)}>Retry</button>
                    </p>
                  )}
                  {checkingTxn && (
                    <p className="text-yellow-400 text-xs mt-1">
                      Checking transaction ID…
                    </p>
                  )}
                  {txnUnique === false && (
                    <p className="text-red-500 text-xs mt-1">❌ {txnMsg}</p>
                  )}
                  {txnUnique === true && (
                    <p className="text-green-400 text-xs mt-1">✅ {txnMsg}</p>
                  )}
                </div>

                {/* SCREENSHOT */}
                <div
                  className="border-2 border-dashed border-primary/30 rounded-lg p-6 text-center cursor-pointer"
                  onClick={() => this.fileInputRef.current.click()}
                >
                  <input
                    ref={this.fileInputRef}
                    type="file"
                    className="hidden"
                    accept={IMAGE_TYPES.join(",")}
                    disabled={isSubmitting}
                    onChange={this.handleFileChange}
                  />

                  {previewUrl ? (
                    <>
                      <img
                        src={previewUrl}
                        alt="Screenshot"
                        className="max-h-40 mx-auto rounded"
                      />
                      <CheckCircle className="mx-auto mt-2 text-primary" />
                    </>
                  ) : (
                    <>
                      <Upload className="mx-auto text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        Upload payment screenshot
                      </p>
                    </>
                  )}
                </div>

                {errors.screenshot && <p role="alert" className="text-red-500">{errors.screenshot}</p>}
                {errors.submission && <p role="alert" className="text-red-500">{errors.submission}</p>}

                {/* SUBMIT */}
                <button
                  type="submit"
                  disabled={isSubmitting || txnUnique !== true}
                  className="w-full cyber-btn py-4 flex justify-center gap-3 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="animate-spin" />
                      Verifying…
                    </>
                  ) : (
                    <>
                      Submit Payment
                      <Shield />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

export default withRouter(Payment);
