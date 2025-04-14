import { useMutation, useQueryClient } from "@tanstack/react-query"
import { type SubmitHandler, useForm } from "react-hook-form"
import {
    Button,
    DialogActionTrigger,
    DialogTitle,
    Input,
    Text,
    VStack,
    Box,
} from "@chakra-ui/react"
import { useState } from "react"
import { FaPlus } from "react-icons/fa"
import { useDropzone } from "react-dropzone"

import { type WorksUploadWorkData, WorksService } from "@/client"
import type { ApiError } from "@/client/core/ApiError"
import useCustomToast from "@/hooks/useCustomToast"
import { handleError } from "@/utils"
import {
    DialogBody,
    DialogCloseTrigger,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogRoot,
    DialogTrigger,
} from "../ui/dialog"
import { Field } from "../ui/field"

const AddWork = () => {
    const [isOpen, setIsOpen] = useState(false)
    const queryClient = useQueryClient()
    const { showSuccessToast } = useCustomToast()
    const {
        register,
        handleSubmit,
        reset,
        setValue,
        watch,
        formState: { errors, isValid, isSubmitting },
    } = useForm<WorksUploadWorkData>({
        mode: "onBlur",
        criteriaMode: "all",
        defaultValues: {
            title: "",
            description: "",
            // Note: We do not prepopulate formData; it will be set via drop.
        },
    })

    // Set up react-dropzone for image file upload.
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        accept: {
            "image/*": [],
        },
        onDrop: (acceptedFiles) => {
            if (acceptedFiles && acceptedFiles.length > 0) {
                // Update the form field "formData" with the uploaded file.
                setValue("formData", { file: acceptedFiles[0] }, { shouldValidate: true })
            }
        },
    })

    // Mutation to call the uploadWork service.
    const mutation = useMutation({
        mutationFn: (data: WorksUploadWorkData) =>
            WorksService.uploadWork({
                title: data.title,
                description: data.description,
                formData: data.formData,
            }),
        onSuccess: () => {
            showSuccessToast("Work created successfully.")
            reset()
            setIsOpen(false)
        },
        onError: (err: ApiError) => {
            handleError(err)
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ["items"] })
        },
    })

    const onSubmit: SubmitHandler<WorksUploadWorkData> = (data) => {
        // Optionally check if data.formData exists before mutating.
        if (!data.formData || !data.formData.file) {
            // You might add a custom error here.
            return
        }
        mutation.mutate(data)
    }

    // Get the uploaded file (if any) to show a preview or the file name.
    const uploadedFile = watch("formData")?.file as File | undefined

    return (
        <DialogRoot
            size={{ base: "xs", md: "md" }}
            placement="center"
            open={isOpen}
            onOpenChange={({ open }) => setIsOpen(open)}
        >
            <DialogTrigger asChild>
                <Button value="add-item" my={4}>
                    <FaPlus fontSize="16px" />
                    Add Work
                </Button>
            </DialogTrigger>
            <DialogContent>
                <form onSubmit={handleSubmit(onSubmit)}>
                    <DialogHeader>
                        <DialogTitle>Add Work</DialogTitle>
                    </DialogHeader>
                    <DialogBody>
                        <Text mb={4}>Fill in the details to add a new work.</Text>
                        <VStack gap={4}>
                            <Field
                                required
                                invalid={!!errors.title}
                                errorText={errors.title?.message}
                                label="Title"
                            >
                                <Input
                                    id="title"
                                    placeholder="Title"
                                    type="text"
                                    {...register("title", {
                                        required: "Title is required.",
                                    })}
                                />
                            </Field>

                            <Field
                                invalid={!!errors.description}
                                errorText={errors.description?.message}
                                label="Description"
                            >
                                <Input
                                    id="description"
                                    placeholder="Description"
                                    type="text"
                                    {...register("description")}
                                />
                            </Field>

                            <Field
                                required
                                invalid={!!errors.formData}
                                errorText={errors.formData ? "An image file is required." : ""}
                                label="Image"
                            >
                                <Box
                                    {...getRootProps()}
                                    border="2px dashed"
                                    borderColor="gray.300"
                                    p={4}
                                    textAlign="center"
                                    cursor="pointer"
                                >
                                    <input {...getInputProps()} />
                                    {isDragActive ? (
                                        <Text>Drop the image here...</Text>
                                    ) : uploadedFile ? (
                                        <Text>{uploadedFile.name}</Text>
                                    ) : (
                                        <Text>
                                            Drag and drop an image here, or click to select one.
                                        </Text>
                                    )}
                                </Box>
                            </Field>
                        </VStack>
                    </DialogBody>

                    <DialogFooter gap={2}>
                        <DialogActionTrigger asChild>
                            <Button variant="subtle" colorScheme="gray" disabled={isSubmitting}>
                                Cancel
                            </Button>
                        </DialogActionTrigger>
                        <Button
                            variant="solid"
                            type="submit"
                            disabled={!isValid || isSubmitting}
                            loading={isSubmitting}
                        >
                            Save
                        </Button>
                    </DialogFooter>
                </form>
                <DialogCloseTrigger />
            </DialogContent>
        </DialogRoot>
    )
}

export default AddWork