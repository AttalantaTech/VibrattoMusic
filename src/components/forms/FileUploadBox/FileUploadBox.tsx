import { CloudUpload } from "lucide-react";
import { useState, useRef, type ChangeEvent, type DragEvent } from "react";
import type { FileInfo } from "../../../common/types";
import { fileSizeInMB } from "../../../common/utils";
import {
	IPHONE_TIP,
	type UploadRules,
	needsIphoneTip,
	rejectionReason,
} from "./uploadRejection";

type FileType =
	| "image/png"
	| "image/jpeg"
	| "image/jpg"
	| "image/gif"
	| "image/svg+xml"
	| "video/mp4"
	| "application/pdf";

interface SingleFileInputProps {
	acceptedTypes?: Array<FileType>;
	// Extensions such as ".eps", for formats whose MIME type browsers report
	// inconsistently (EPS may come as "application/postscript", "image/x-eps"
	// or even empty on Windows)
	acceptedExtensions?: Array<`.${string}`>;
	onFileSelected?: (file: File | null) => void;
	// With multiple, every valid file is handed over at once, so the caller
	// can save the whole batch in a single request
	multiple?: boolean;
	onFilesSelected?: (files: Array<File>) => void;
	maxSizeMB?: number;
	className?: string;
}

export const FileUploadBox = ({
	acceptedTypes = ["image/png", "image/jpeg"],
	acceptedExtensions = [],
	onFileSelected,
	multiple = false,
	onFilesSelected,
	maxSizeMB = 5,
	className = "",
}: SingleFileInputProps) => {
	const fileInputRef = useRef<HTMLInputElement>(null);
	const [currentFile, setCurrentFile] = useState<FileInfo | null>(null);
	const [isDragging, setIsDragging] = useState(false);
	// One line per refused file, saying which rule it broke
	const [errors, setErrors] = useState<Array<string>>([]);
	const [showIphoneTip, setShowIphoneTip] = useState(false);
	const rules: UploadRules = { acceptedTypes, acceptedExtensions, maxSizeMB };

	const reportRejected = (files: Array<File>) => {
		const rejected = files.filter((file) => rejectionReason(file, rules));
		setErrors(rejected.map((file) => rejectionReason(file, rules) ?? ""));
		setShowIphoneTip(needsIphoneTip(rejected, rules));
		return files.filter((file) => !rejectionReason(file, rules));
	};

	const triggerFileInput = () => {
		fileInputRef.current?.click();
	};

	// Type by MIME type or, for the listed formats, by extension; then size
	const validateFile = (file: File): boolean =>
		reportRejected([file]).length === 1;

	const handleMultipleFiles = (fileList: FileList | null) => {
		const validFiles = reportRejected(Array.from(fileList ?? []));

		if (validFiles.length === 0) return;

		setCurrentFile(
			validFiles.length === 1 && validFiles[0]
				? {
						name: validFiles[0].name,
						size: fileSizeInMB(validFiles[0].size),
					}
				: {
						name: `${validFiles.length} arquivos selecionados`,
						size: fileSizeInMB(
							validFiles.reduce((total, file) => total + file.size, 0)
						),
					}
		);
		onFilesSelected?.(validFiles);
	};

	const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
		if (multiple) {
			handleMultipleFiles(event.target.files);
			event.target.value = "";
			return;
		}

		const file = event.target.files?.[0] || null;

		if (file && validateFile(file)) {
			setCurrentFile({
				name: file.name,
				size: fileSizeInMB(file.size),
			});
			onFileSelected?.(file);
		} else {
			onFileSelected?.(null);
		}

		// Reset input to allow selecting the same file again
		if (event.target) {
			event.target.value = "";
		}
	};

	const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
		event.preventDefault();
		setIsDragging(true);
	};

	const handleDragLeave = () => {
		setIsDragging(false);
	};

	const handleDrop = (event: DragEvent<HTMLDivElement>) => {
		event.preventDefault();
		setIsDragging(false);

		if (multiple) {
			handleMultipleFiles(event.dataTransfer.files);
			return;
		}

		const file = event.dataTransfer.files?.[0] || null;

		if (file && validateFile(file)) {
			setCurrentFile({
				name: file.name,
				size: fileSizeInMB(file.size),
			});
			onFileSelected?.(file);
		} else {
			onFileSelected?.(null);
		}
	};

	const acceptString = [...acceptedTypes, ...acceptedExtensions].join(",");
	const acceptedLabel = [
		...acceptedTypes.map((type) => type.split("/")[1]),
		...acceptedExtensions.map((extension) => extension.slice(1)),
	].join(", ");

	return (
		<div
			className={`flex flex-col w-full items-center justify-center gap-2 ${className}`}
		>
			{/* Main Upload Box */}
			<div
				className={`flex flex-col justify-center items-center bg-white border text-gray-500 gap-4 py-6 px-5 w-full transition-colors rounded-lg cursor-pointer ${
					isDragging
						? "border-primary-500 bg-primary-50"
						: "border-gray-200 hover:border-gray-300"
				} ${errors.length > 0 ? "border-red-500" : ""}`}
				onClick={triggerFileInput}
				onDragLeave={handleDragLeave}
				onDragOver={handleDragOver}
				onDrop={handleDrop}
			>
				<div className="bg-gray-100 h-12 w-12 flex items-center justify-center">
					<CloudUpload className="text-gray-500" size={24} />
				</div>
				<div className="flex flex-col gap-1 w-full items-center text-center">
					<p>
						<span
							className="font-semibold text-[#085ec5] cursor-pointer"
							onClick={triggerFileInput}
						>
							Clique aqui{" "}
						</span>
						ou arraste e solte
					</p>
					<p className="text-xs text-gray-400">
						{acceptedLabel} (max. {maxSizeMB}MB)
					</p>
					{currentFile && (
						<p>
							{currentFile.name}: {currentFile.size}
						</p>
					)}
				</div>
			</div>

			{errors.length > 0 && (
				<div className="flex w-full flex-col gap-1 mt-1" role="alert">
					{errors.map((message, index) => (
						<p key={index} className="text-sm text-red-500 break-words">
							{message}
						</p>
					))}
					{showIphoneTip && (
						<p className="text-sm text-gray-600">{IPHONE_TIP}</p>
					)}
				</div>
			)}

			<input
				ref={fileInputRef}
				accept={acceptString}
				className="hidden"
				type="file"
				multiple={multiple}
				onChange={handleFileChange}
			/>
		</div>
	);
};
